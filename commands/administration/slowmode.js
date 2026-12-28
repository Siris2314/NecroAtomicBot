const ms = require("ms");

const MAX_SLOWMODE = 6 * 60 * 60_000;

module.exports = {
  name: "slowmode",
  description: "enables slowmode in a channel",
  usage: "[time, for example 10s]",
  permission: "ManageChannels",
  async execute(message, args, client) {
    const milliseconds = args[0] ? ms(args[0]) : 0;
    if (milliseconds === 0) {
      await message.channel.setRateLimitPerUser(0);
      return message.channel.send("Slowmode has been removed");
    }
    if (!milliseconds) return message.channel.send("Not a valid time, try 10s or 5m");
    if (milliseconds < 1000 || milliseconds > MAX_SLOWMODE) return message.channel.send("Slowmode has to be between 1 second and 6 hours");
    await message.channel.setRateLimitPerUser(Math.round(milliseconds / 1000));
    return message.channel.send(`The slowmode for this channel has been set to ${ms(milliseconds, { long: true })}`);
  },
};
