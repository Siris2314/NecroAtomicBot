const discord = require("discord.js");
const { truncate } = require("../../classes/util");

const { EmbedBuilder } = discord;
const DOCS = "https://discord.js.org/docs/packages/discord.js";
const isClass = (value) => typeof value === "function" && /^class\b/.test(Function.prototype.toString.call(value));
const classes = Object.entries(discord).filter(([, value]) => isClass(value));
const enums = Object.entries(discord).filter(([name, value]) => value && typeof value === "object" && /^[A-Z]/.test(name));

/** Own methods and getters of a class. */
const members = (value) =>
  Object.entries(Object.getOwnPropertyDescriptors(value.prototype))
    .filter(([name]) => name !== "constructor" && !name.startsWith("_"))
    .map(([name, descriptor]) => (typeof descriptor.value === "function" ? `${name}()` : name));

module.exports = {
  name: "docs",
  description: "Returns Discord Documentation",
  usage: "<class, for example GuildMember>",
  async execute(message, args) {
    const [query, member] = args.join("").toLowerCase().replace("()", "").split(/[#.]/);
    if (!query) return message.channel.send("Please provide a class to look up, for example `GuildMember`");
    const find = (list) => list.find(([name]) => name.toLowerCase() === query) ?? list.find(([name]) => name.toLowerCase().includes(query));
    const embed = new EmbedBuilder().setColor("Blurple").setFooter({ text: `discord.js ${discord.version}` });

    const found = find(classes);
    if (found) {
      const [name, value] = found;
      const names = members(value);
      const match = member && names.find((entry) => entry.toLowerCase().replace("()", "") === member);
      const parent = Object.getPrototypeOf(value).name;
      embed
        .setTitle(match ? `${name}#${match}` : name)
        .setURL(`${DOCS}/${discord.version}/${name}:Class${match ? `#${match.replace("()", "")}` : ""}`)
        .setDescription(parent ? `extends **${parent}**` : null)
        .addFields({ name: "Methods and properties", value: truncate(names.map((entry) => `\`${entry}\``).join(" ") || "None", 1024) });
      return message.channel.send({ embeds: [embed] });
    }
    const foundEnum = find(enums);
    if (!foundEnum) return message.channel.send("Could not find in documentation");
    const keys = Object.keys(foundEnum[1]).filter((key) => Number.isNaN(Number(key)));
    embed.setTitle(foundEnum[0]).setDescription(truncate(keys.map((key) => `\`${key}\``).join(" ") || "None", 4096));
    return message.channel.send({ embeds: [embed] });
  },
};
