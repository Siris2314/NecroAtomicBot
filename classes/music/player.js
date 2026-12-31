const {
  AudioPlayerStatus, NoSubscriberBehavior, StreamType, VoiceConnectionDisconnectReason, VoiceConnectionStatus,
  createAudioPlayer, createAudioResource, entersState,
} = require("@discordjs/voice");
const { MessageFlags } = require("discord.js");
const { streamDirect } = require("./direct");
const library = require("./library");
const { LOOP_NAMES, addedCard, bold, count, note, nowPlayingCard, playedCard, playlistCard, problem, queuePages } = require("./embeds");
const { answer, controls } = require("./helpers");
const { streamMatch } = require("./matches");
const resolver = require("./resolver");
const { connect } = require("./voice");
const ytdlp = require("./ytdlp");
const { formatSeconds, shuffle, truncate } = require("../util");

const IDLE_TIME = 10 * 60_000;
const EMPTY_TIME = 30_000;
const PRELOAD_AFTER = 10_000; // the song that has just started goes first
const REPEAT = { OFF: 0, SONG: 1, QUEUE: 2 };

class Queue {
  constructor(player, guild, textChannel) {
    this.player = player;
    this.guild = guild;
    this.textChannel = textChannel;
    this.songs = []; // songs[0] is the one that is playing
    this.repeatMode = REPEAT.OFF;
    this.volume = 100;
    this.connection = null;
    this.destroyed = false;
    this.failures = 0;
    this.current = null; // { resource, stop } of the running song
    this.match = null; // { song, shown } when another site plays the song
    this.loading = null; // the command whose answer turns into the first card
    this.card = null; // { song, message, over } of the song that is playing
    this.next = null; // { song, source } of the song that is loaded early
    this.turn = 0; // goes up with every song change, so that late results of skipped songs are ignored

    this.audio = createAudioPlayer({ behaviors: { noSubscriber: NoSubscriberBehavior.Play } });
    this.audio.on(AudioPlayerStatus.Idle, () => {
      if (this.current) this.advance();
    });
    this.audio.on("error", (error) => console.error("[music] Playback error:", error.message));
  }

  get nowPlaying() { return this.songs[0] ?? null; }
  get paused() { return this.audio.state.status === AudioPlayerStatus.Paused; }
  get playedSeconds() { return (this.current?.resource.playbackDuration ?? 0) / 1000; }
  get channelId() { return this.connection?.joinConfig.channelId ?? null; }

  async join(voiceChannel) {
    if (this.channelId === voiceChannel.id && this.connection.state.status === VoiceConnectionStatus.Ready) return;
    if (!voiceChannel.joinable && this.channelId !== voiceChannel.id) {
      throw new resolver.UserError(`I cannot join ${voiceChannel}. Please check my permissions and the member limit.`);
    }
    let connection;
    try {
      connection = await connect(voiceChannel, { selfDeaf: true }, this.connection);
    } catch {
      this.destroy();
      throw new resolver.UserError("I could not connect to the voice channel. Please try again.");
    }
    if (this.destroyed) {
      if (connection.state.status !== VoiceConnectionStatus.Destroyed) connection.destroy();
      throw new resolver.UserError("The music was stopped while I was joining.");
    }
    if (connection !== this.connection) {
      this.connection = connection;
      this.watchConnection(connection);
    }
    if (voiceChannel.isVoiceBased() && voiceChannel.type === 13) {
      await this.guild.members.me.voice.setSuppressed(false).catch(() => {}); // stage channels start muted
    }
    this.connection.subscribe(this.audio);
  }

  watchConnection(connection) {
    connection.on(VoiceConnectionStatus.Destroyed, () => this.destroy());
    connection.on(VoiceConnectionStatus.Disconnected, async (_, state) => {
      const kicked = state.reason === VoiceConnectionDisconnectReason.WebSocketClose && state.closeCode === 4014;
      try {
        // A move to another channel reconnects by itself; a kick does not.
        await Promise.race([
          entersState(connection, VoiceConnectionStatus.Signalling, 5_000),
          entersState(connection, VoiceConnectionStatus.Connecting, 5_000),
        ]);
      } catch {
        if (this.destroyed) return;
        if (!kicked && connection.rejoinAttempts < 3 && connection.rejoin()) return;
        this.destroy();
      }
    });
  }

  /** What is really playing, which can be a match from another site. */
  get playing() { return this.match?.song === this.nowPlaying ? this.match.shown : this.nowPlaying; }

  /** Adds songs, answers the command, and starts playing when nothing is on. */
  add(songs, playlist, interaction) {
    const wasEmpty = this.songs.length === 0;
    this.songs.push(...songs);
    let reply;
    if (playlist) reply = playlistCard(playlist, songs);
    else if (songs.length > 1) reply = note(`➕ Added ${count(songs.length)} to the queue`);
    else if (!wasEmpty) reply = addedCard(songs[0], this.songs.length);
    else {
      reply = note(`🔎 Loading ${bold(songs[0].name)}...`);
      this.loading = interaction; // this answer turns into the card of the song
    }
    answer(interaction, reply).catch(() => {});
    if (wasEmpty) this.play();
    else this.planPreload();
  }

  /** The song that plays when the current one ends. */
  get upNext() {
    if (this.repeatMode === REPEAT.SONG) return this.songs[0];
    return this.songs[1] ?? (this.repeatMode === REPEAT.QUEUE ? this.songs[0] : undefined);
  }

  planPreload() {
    clearTimeout(this.preloadTimer);
    this.preloadTimer = setTimeout(() => this.preload(), PRELOAD_AFTER);
  }

  /** Loads the next song while this one plays, so that there is no gap between them. */
  preload() {
    const song = this.upNext;
    if (this.destroyed || !this.current || this.next?.song === song) return;
    this.dropNext();
    // Files start quickly, and a radio station would be behind by the time it is on.
    if (!song || song.direct || song.library) return;
    const source = this.open(song, { early: true });
    source.catch((error) => console.error(`[music] Could not load ${song.name} early:`, error.message));
    this.next = { song, source };
  }

  /** Gives the song that was loaded early, or null when it is another one or did not load. */
  async takeNext(song) {
    const { next } = this;
    if (next?.song !== song) {
      this.dropNext();
      return null;
    }
    this.next = null;
    const source = await next.source.catch(() => null);
    if (!source?.details?.live) return source;
    source.stop(); // a live stream has to start from now
    return null;
  }

  dropNext() {
    this.next?.source.then(({ stop }) => stop(), () => {});
    this.next = null;
  }

  /** Posts a message, in place of the "Loading" answer when there is one. */
  async post(embed, components = []) {
    const payload = { embeds: [embed], components };
    const { loading } = this;
    this.loading = null;
    const message = await loading?.editReply(payload).catch(() => null);
    return message ?? this.textChannel?.send(payload).catch(() => null) ?? null;
  }

  endLoading(text) {
    if (this.loading) answer(this.loading, text).catch(() => {});
    this.loading = null;
  }

  /** Shows the card of the song that has just started. */
  showCard() {
    const song = this.nowPlaying;
    // A repeated song keeps its card.
    if (this.card?.song === song) return;
    this.retireCard();
    this.card = { song, over: playedCard(this), message: this.post(nowPlayingCard(this), [controls(this)]) };
  }

  /** Marks the card of a song that is over, and takes its buttons off. */
  retireCard() {
    const { card } = this;
    this.card = null;
    card?.message.then((message) => message?.edit({ embeds: [card.over], components: [] })).catch(() => {});
  }

  /** @param {{ early?: boolean }} [options] early: another song is still playing, so members are not told about the search */
  async open(song, { early = false } = {}) {
    if (song.library) {
      const { stream, stop } = await streamDirect(null, { file: await library.pathOf(this.guild.id, song.library) });
      return { stream, stop };
    }
    if (song.direct) return streamDirect(song.url, { live: song.live });
    const own = await library.match(this.guild.id, song.name).catch((error) => {
      console.error("[library]", error.message);
      return null;
    });
    if (own) {
      try {
        const { stream, stop } = await streamDirect(null, { file: library.fileOf(own) });
        return { stream, stop, found: { site: "Library", title: own.Name, duration: own.Seconds } };
      } catch (error) {
        console.error(`[library] ${own.Name}: ${error.message}`);
      }
    }
    let blocked = false;
    if (!song.search && song.url) {
      try {
        return await ytdlp.stream(song.url);
      } catch (error) {
        console.error(`[music] ${song.url}: ${error.message}`);
        if (!error.blocked) throw error;
        blocked = true;
      }
    } else {
      try {
        return await ytdlp.stream(`ytsearch1:${song.search}`);
      } catch (error) {
        console.error(`[music] ${song.search}: ${error.message}`);
        blocked = Boolean(error.blocked);
      }
    }
    // YouTube often refuses servers in data centres, so look for the same song elsewhere.
    if (blocked && !early) this.explainSearch(song);
    return streamMatch(song.name, song.seconds || (await resolver.findLength(song.name)));
  }

  explainSearch(song) {
    const text = `🔎 YouTube refused ${bold(song.name)}, so I am looking for the original on SoundCloud and Audius. This can take a while.`;
    if (this.loading) answer(this.loading, text).catch(() => {});
    else if (!this.warned) this.textChannel?.send({ embeds: [note(text)] }).catch(() => {});
    this.warned = true;
  }

  async play() {
    clearTimeout(this.idleTimer);
    clearTimeout(this.preloadTimer);
    const turn = ++this.turn;
    this.stopCurrent();
    const song = this.songs[0];
    if (this.destroyed) return;
    if (!song) {
      this.dropNext();
      this.retireCard();
      this.endLoading("The song was removed.");
      this.idleTimer = setTimeout(() => this.destroy(), IDLE_TIME);
      return;
    }

    let source;
    try {
      source = (await this.takeNext(song)) ?? (await this.open(song));
    } catch (error) {
      if (turn !== this.turn || this.destroyed) return;
      this.post(problem(`I could not play ${bold(song.name)}: ${truncate(error.message, 300)}`));
      this.songs.shift();
      if (++this.failures >= 5) {
        this.post(problem("Several songs in a row failed, so I stopped the queue."));
        this.destroy();
        return;
      }
      this.play();
      return;
    }
    if (turn !== this.turn || this.destroyed) {
      source.stop();
      return;
    }

    this.failures = 0;
    const resource = createAudioResource(source.stream, { inputType: StreamType.Raw, inlineVolume: true });
    resource.volume.setVolume(this.volume / 100);
    this.current = { resource, stop: source.stop };
    this.audio.play(resource);
    const { details, found } = source;
    // The length of a match belongs to the match.
    if (details?.seconds && !found) Object.assign(song, { seconds: details.seconds, duration: formatSeconds(details.seconds) });
    if (details?.live && !song.live) song.duration = "LIVE";
    if (details?.title && !song.live) song.name = details.artist ? `${details.artist} - ${details.title}` : details.title;
    // Show where a match from another site comes from.
    this.match = found && {
      song,
      shown: {
        ...song,
        name: found.title,
        author: found.uploader ?? "",
        site: found.site,
        seconds: found.duration ?? 0,
        duration: found.duration ? formatSeconds(found.duration) : "Unknown",
      },
    };
    this.showCard();
    this.planPreload();
  }

  stopCurrent() {
    const current = this.current;
    this.current = null;
    if (!current) return;
    this.audio.stop(true);
    current.stop();
  }

  /** Moves to the next song. `skipped` songs are not repeated in "song" mode. */
  advance({ skipped = false } = {}) {
    if (!this.songs.length) return;
    if (this.repeatMode !== REPEAT.SONG || skipped) {
      const song = this.songs.shift();
      if (this.repeatMode === REPEAT.QUEUE) this.songs.push(song);
    }
    this.play();
  }

  /** @param {number} count how many songs to move forward */
  skip(count = 1) {
    const passed = this.songs.splice(0, count - 1);
    if (this.repeatMode === REPEAT.QUEUE) this.songs.push(...passed);
    this.advance({ skipped: true });
  }

  setPaused(paused) { return paused ? this.audio.pause() : this.audio.unpause(); }
  setRepeatMode(mode) {
    this.repeatMode = mode;
    this.planPreload();
  }
  setVolume(volume) {
    this.volume = volume;
    this.current?.resource.volume.setVolume(volume / 100);
  }
  shuffle() {
    this.songs = [...this.songs.slice(0, 1), ...shuffle(this.songs.slice(1))];
    this.planPreload();
  }
  clearQueue() {
    this.songs.length = Math.min(1, this.songs.length);
    this.planPreload();
  }
  remove(index) {
    const [song] = this.songs.slice(index, index + 1);
    if (index === 0) this.advanceAfterRemoval();
    else {
      this.songs.splice(index, 1);
      this.planPreload();
    }
    return song;
  }
  advanceAfterRemoval() {
    this.songs.shift();
    this.play();
  }

  stop() {
    this.destroy();
  }

  destroy() {
    if (this.destroyed) return;
    this.destroyed = true;
    this.turn++;
    clearTimeout(this.idleTimer);
    clearTimeout(this.emptyTimer);
    clearTimeout(this.preloadTimer);
    this.dropNext();
    this.retireCard();
    this.endLoading("The music was stopped.");
    this.songs = [];
    this.stopCurrent();
    if (this.connection && this.connection.state.status !== VoiceConnectionStatus.Destroyed) this.connection.destroy();
    if (this.player.queues.get(this.guild.id) === this) this.player.queues.delete(this.guild.id);
  }
}

class Player {
  constructor(client) {
    this.client = client;
    this.queues = new Map();
  }

  getQueue(guildId) { return this.queues.get(guildId); }

  createQueue(guild, textChannel) {
    let queue = this.queues.get(guild.id);
    if (!queue) {
      queue = new Queue(this, guild, textChannel);
      this.queues.set(guild.id, queue);
    }
    queue.textChannel = textChannel;
    return queue;
  }

  /** Joins the member's voice channel and adds songs. */
  async enqueue(interaction, { songs, playlist }) {
    const queue = this.createQueue(interaction.guild, interaction.channel);
    try {
      await queue.join(interaction.member.voice.channel);
    } catch (error) {
      if (!queue.songs.length) queue.destroy();
      throw error;
    }
    queue.add(songs, playlist, interaction);
    return queue;
  }

  /** Leaves when only bots are left in the voice channel. */
  handleVoiceState(oldState, newState) {
    const queue = this.queues.get(newState.guild.id);
    if (!queue?.channelId) return;
    const channel = newState.guild.channels.cache.get(queue.channelId);
    const listeners = channel?.members.filter((member) => !member.user.bot).size ?? 0;
    if (listeners) {
      clearTimeout(queue.emptyTimer);
      queue.emptyTimer = null;
    } else if (!queue.emptyTimer) {
      queue.emptyTimer = setTimeout(() => {
        queue.post(note("👋 I left the voice channel because no one was with me."));
        queue.destroy();
      }, EMPTY_TIME);
    }
  }

  /** The buttons below a song and below /queue. */
  async handleButton(interaction) {
    const privately = (embed) => interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
    const queue = this.getQueue(interaction.guildId);
    if (!queue?.nowPlaying) return privately(problem("Nothing is playing right now."));
    if (interaction.customId === "music:queue") return privately(queuePages(queue)[0]);
    if (interaction.member.voice.channelId !== queue.channelId) return privately(problem("Join my voice channel to use the buttons."));

    const { name } = queue.playing;
    switch (interaction.customId) {
      case "music:pause":
      case "music:resume":
        queue.setPaused(interaction.customId === "music:pause");
        return this.refresh(interaction, queue);
      case "music:loop":
        queue.setRepeatMode((queue.repeatMode + 1) % LOOP_NAMES.length);
        return this.refresh(interaction, queue);
      case "music:skip":
        if (queue.songs.length === 1) return privately(problem("There is no other song in the queue."));
        queue.skip();
        return interaction.reply({ embeds: [note(`⏭️ ${interaction.user} skipped ${bold(name)}`)] });
      case "music:stop":
        queue.stop();
        return interaction.reply({ embeds: [note(`⏹️ ${interaction.user} stopped the music`)] });
      default:
        return undefined;
    }
  }

  /** Redraws the message whose button was pressed. */
  refresh(interaction, queue) {
    const { message } = interaction;
    const components = message.components.map((row) => (row.components[0]?.customId?.startsWith("music:") ? controls(queue) : row));
    const isCard = /Now playing|Paused/.test(message.embeds[0]?.author?.name ?? "");
    return interaction.update(isCard ? { embeds: [nowPlayingCard(queue)], components } : { components });
  }
}

module.exports = { Player, Queue, REPEAT };
