const Birthday = require("../../schemas/birthday");

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const DAYS = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

function ordinal(number) {
  if (number >= 11 && number <= 13) return `${number}th`;
  return `${number}${{ 1: "st", 2: "nd", 3: "rd" }[number % 10] ?? "th"}`;
}

module.exports = {
  name: "set-birthday",
  description: "Sets Birthday",
  usage: "<day/month>",
  async execute(message, args) {
    const [, day, month] = args.join("").match(/^(\d{1,2})\/(\d{1,2})$/)?.map(Number) ?? [];
    if (!day || !month) return message.channel.send("Please specify the day and the month as numbers, for example `24/12`");
    if (month > 12) return message.channel.send("Wrong month format");
    if (day > DAYS[month - 1]) return message.channel.send("Wrong day format");
    const birthday = `${ordinal(day)} of ${MONTHS[month - 1]}`;
    await Birthday.updateOne({ User: message.author.id }, { $set: { Birthday: birthday } }, { upsert: true });
    return message.channel.send(`Saved ${message.author.username}'s birthday to ${birthday}`);
  },
};
