// Joins voice channels, for the music player and for short clips.
const { NetworkingStatusCode, VoiceConnectionStatus, entersState, joinVoiceChannel } = require("@discordjs/voice");

const ATTEMPTS = 2;

/**
 * Discord sends two events after a join, in any order. @discordjs/voice 0.19 waits forever when the voice server
 * comes first (https://github.com/discordjs/discord.js/issues/11553), so that event is given to it again.
 */
const inAnyOrder = (adapterCreator) => (methods) => {
  let server = null;
  let hasState = false;
  return adapterCreator({
    ...methods,
    onVoiceServerUpdate(data) {
      if (!hasState) server = data;
      methods.onVoiceServerUpdate(data);
    },
    onVoiceStateUpdate(data) {
      methods.onVoiceStateUpdate(data);
      hasState = true;
      if (server) methods.onVoiceServerUpdate(server);
      server = null;
    },
  });
};

/** Names the step that did not finish, for the log. */
function describe({ status, networking }) {
  const step = networking && NetworkingStatusCode[networking.state.code];
  const hint = step === "UdpHandshaking" ? ". No answer over UDP: a firewall may be blocking the bot" : "";
  return `${status}${step ? `, ${step}` : ""}${hint}`;
}

/** Joins a voice channel, or moves there, and resolves when sound can be sent. */
async function connect(channel, options = {}, existing = null) {
  for (let attempt = 1; ; attempt++) {
    const connection = joinVoiceChannel({
      channelId: channel.id,
      guildId: channel.guild.id,
      adapterCreator: inAnyOrder(channel.guild.voiceAdapterCreator),
      ...options,
    });
    if (connection !== existing) connection.on("error", (error) => console.error("[voice]", error.message));
    try {
      return await entersState(connection, VoiceConnectionStatus.Ready, 15_000);
    } catch (error) {
      console.error(`[voice] Could not connect (attempt ${attempt}), stopped at: ${describe(connection.state)}`);
      if (connection.state.status !== VoiceConnectionStatus.Destroyed) connection.destroy();
      if (connection === existing || attempt === ATTEMPTS) throw error;
    }
  }
}

module.exports = { connect };
