// Loads every command and event and checks the slash commands against Discord's rules. Needs no token.
process.env.NECRO_TEST = "1";
process.env.token ||= "check";
process.env.mongoPath ||= "check";
const { ApplicationCommandType, ApplicationCommandOptionType } = require("discord.js");
const { client, loadAll } = require("../index");

const NAME = /^[-_\p{L}\p{N}]{1,32}$/u;
const NESTED = [ApplicationCommandOptionType.Subcommand, ApplicationCommandOptionType.SubcommandGroup];
const problems = [];

function checkOptions(where, options) {
  if (options.length > 25) problems.push(`${where}: more than 25 options`);
  if (new Set(options.map(({ name }) => name)).size !== options.length) problems.push(`${where}: two options with the same name`);
  let optional = false;
  for (const option of options) {
    const path = `${where} ${option.name}`;
    if (!NAME.test(option.name) || option.name !== option.name.toLowerCase()) problems.push(`${path}: invalid name`);
    if (!option.description || option.description.length > 100) problems.push(`${path}: the description needs 1 to 100 characters`);
    if (!ApplicationCommandOptionType[option.type]) problems.push(`${path}: unknown type ${option.type}`);
    if (option.choices?.length > 25) problems.push(`${path}: more than 25 choices`);
    if (NESTED.includes(option.type)) checkOptions(path, option.options ?? []);
    else if (!option.required) optional = true;
    else if (optional) problems.push(`${path}: required options must come before optional ones`);
  }
}

loadAll();
let chatCommands = 0;
for (const command of client.slashCommands.values()) {
  if ((command.type ?? ApplicationCommandType.ChatInput) !== ApplicationCommandType.ChatInput) continue;
  chatCommands++;
  if (!NAME.test(command.name) || command.name !== command.name.toLowerCase()) problems.push(`/${command.name}: invalid name`);
  if (!command.description || command.description.length > 100) problems.push(`/${command.name}: the description needs 1 to 100 characters`);
  checkOptions(`/${command.name}`, command.options ?? []);
}
if (chatCommands > 100) problems.push(`${chatCommands} slash commands, but Discord allows 100`);

for (const problem of problems) console.error(problem);
console.log(`${client.commands.size} prefix commands, ${client.slashCommands.size} slash commands, ${problems.length} problems`);
process.exit(problems.length || process.exitCode ? 1 : 0);
