const {
  AudioPlayerStatus, NoSubscriberBehavior, StreamType, VoiceConnectionDisconnectReason, VoiceConnectionStatus,
  createAudioPlayer, createAudioResource, entersState,
} = require("@discordjs/voice");
const { EmbedBuilder, MessageFlags } = require("discord.js");
const { streamDirect } = require("./direct");
const { streamMatch } = require("./matches");
const resolver = require("./resolver");
const { connect } = require("./voice");
const ytdlp = require("./ytdlp");
const { formatSeconds, shuffle, truncate } = require("../util");

const COLOR = "#2f3136";
const IDLE_TIME = 10 * 60_000;
const EMPTY_TIME = 30_000;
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

  /** Adds songs and starts playing when nothing is on. */
  add(songs, playlist) {
    const wasEmpty = this.songs.length === 0;
    this.songs.push(...songs);
    if (playlist) {
      this.announce(
        new EmbedBuilder()
          .setTitle("**Playlist Added**")
          .addFields(
            { name: "Playlist Name", value: truncate(playlist.name, 1024) },
            { name: "Number of Songs", value: String(songs.length) }
          )
          .setThumbnail(playlist.thumbnail ?? null)
      );
    } else if (!wasEmpty) {
      this.announce(this.songEmbed("**Added Song to Queue**", songs[0]));
    }
    if (wasEmpty) this.play();
  }

  songEmbed(title, song) {
    return new EmbedBuilder()
      .setTitle(title)
      .addFields(
        { name: "Song Name", value: truncate(song.name, 1024) },
        { name: "Song Duration", value: song.duration }
      )
      .setThumbnail(song.thumbnail ?? null);
  }

  announce(content) {
    const payload = typeof content === "string" ? { content } : { embeds: [content.setColor(COLOR).setTimestamp()] };
    this.textChannel?.send(payload).catch(() => {});
  }

  async open(song) {
    if (song.direct) return streamDirect(song.url, { live: song.live });
    let blocked = Boolean(song.youtubeBlocked);
    if (blocked) {
      // Already refused when the link was looked up.
    } else if (!song.search && song.url) {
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
    if (blocked && !this.warned) {
      this.warned = true;
      this.announce("YouTube is refusing this server right now, so I am looking for the closest matches on SoundCloud and Audius. This can take a while.");
    }
    return streamMatch(song.search ?? song.name, song.seconds);
  }

  async play() {
    clearTimeout(this.idleTimer);
    const turn = ++this.turn;
    this.stopCurrent();
    const song = this.songs[0];
    if (this.destroyed) return;
    if (!song) {
      this.idleTimer = setTimeout(() => this.destroy(), IDLE_TIME);
      return;
    }

    let source;
    try {
      source = await this.open(song);
    } catch (error) {
      if (turn !== this.turn || this.destroyed) return;
      this.announce(`I could not play **${truncate(song.name, 200)}**: ${truncate(error.message, 300)}`);
      this.songs.shift();
      if (++this.failures >= 5) {
        this.announce("Several songs in a row failed, so I stopped the queue.");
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
    const { details } = source;
    if (details?.seconds) Object.assign(song, { seconds: details.seconds, duration: formatSeconds(details.seconds) });
    if (details?.title && !song.live) song.name = details.artist ? `${details.artist} - ${details.title}` : details.title;
    // A match from another site can be another version, so show what is really playing.
    const { found } = source;
    const isOther = song.seconds && found?.duration && Math.abs(found.duration - song.seconds) > song.seconds * 0.15;
    const shown = found
      ? {
          ...song,
          name: `${found.title} (${found.site}${isOther ? ", probably another version" : ""})`,
          duration: found.duration ? formatSeconds(found.duration) : "Unknown",
        }
      : song;
    this.announce(this.songEmbed("**Now Playing**", shown));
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
  setRepeatMode(mode) { this.repeatMode = mode; }
  setVolume(volume) {
    this.volume = volume;
    this.current?.resource.volume.setVolume(volume / 100);
  }
  shuffle() { this.songs = [...this.songs.slice(0, 1), ...shuffle(this.songs.slice(1))]; }
  clearQueue() { this.songs.length = Math.min(1, this.songs.length); }
  remove(index) {
    const [song] = this.songs.slice(index, index + 1);
    if (index === 0) this.advanceAfterRemoval();
    else this.songs.splice(index, 1);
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
    queue.add(songs, playlist);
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
        queue.announce("Left the channel because no one was with me.");
        queue.destroy();
      }, EMPTY_TIME);
    }
  }

  /** Pause, resume and skip buttons below /queue and /nowplaying. */
  async handleButton(interaction) {
    const privately = (content) => interaction.reply({ content, flags: MessageFlags.Ephemeral });
    const queue = this.getQueue(interaction.guildId);
    if (!queue?.nowPlaying) return privately("No songs are playing.");
    if (interaction.member.voice.channelId !== queue.channelId) return privately("Join my voice channel to use the buttons.");

    switch (interaction.customId) {
      case "music:pause":
        queue.setPaused(true);
        return interaction.reply("Music paused.");
      case "music:resume":
        queue.setPaused(false);
        return interaction.reply("Music resumed.");
      case "music:skip":
        if (queue.songs.length === 1) return privately("There is no other song in the queue.");
        queue.skip();
        return interaction.reply({ content: `Now playing: ${queue.nowPlaying.name}`, allowedMentions: { parse: [] } });
      default:
        return undefined;
    }
  }
}

module.exports = { Player, Queue, REPEAT };
