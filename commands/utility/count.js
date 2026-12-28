const Count = require("../../schemas/count");

module.exports = {
  name: "count",
  description: "Check the next Count",
  async execute(message) {
    const data = await Count.findOne({ Guild: message.guild.id }).lean();
    return message.reply(data ? `Next Count In <#${data.Channel}> is ${data.Count + 1}` : "There is no counting channel in this server");
  },
};
