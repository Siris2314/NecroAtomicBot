const { play, voiceProblem } = require("../../classes/clips");
const { isSpotify, spotifyPreview } = require("../../classes/lookup");

module.exports = {
  name: "spotinfo",
  description: "Returns spotify info on a track and plays a preview in a voice channel",
  usage: "<spotify link>",
  async execute(message, args, client) {
    if (!isSpotify(args[0])) return message.channel.send("Please provide a Spotify link to find the preview of");
    let preview;
    try {
      preview = await spotifyPreview(args[0]);
    } catch (error) {
      console.error("spotinfo:", error.message);
      return message.channel.send("Invalid Spotify Track URL");
    }
    const problem = preview.audio ? voiceProblem(client, message.member) : "Spotify has no preview for this track.";
    await message.channel.send({ content: problem ? `Not playing the preview: ${problem}` : undefined, embeds: [preview.embed] });
    if (!problem) await play(client, message.member, preview.audio);
    return undefined;
  },
};
