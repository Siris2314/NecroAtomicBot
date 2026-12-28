const { ApplicationCommandOptionType } = require("discord.js");

/** The enable/disable option that most setup commands start with. */
const toggle = (description) => ({
  name: "choice",
  description,
  type: ApplicationCommandOptionType.String,
  required: true,
  choices: [
    { name: "enable", value: "enable" },
    { name: "disable", value: "disable" },
  ],
});

module.exports = { toggle };
