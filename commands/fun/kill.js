const { random } = require("../../classes/util");

const deaths = (killer, user) => [
  `${killer} sat on ${user}, as the other sadly *suffocated*`,
  `${user} dies from dancing too hard`,
  `${user} died from a heart attack`,
  `${user} died from not eating much ass`,
  `..Noo, ${killer} killed them right away, ${user} seems really nice.. why them`,
  `${user} went to fight ${killer}, but got **knocked** out on first round  `,
  `${user} tripped and sadly died`,
  `${user} was begging for forgiveness, but ${killer} killed them right away`,
  `${user} died from aids`,
  `${killer} couldn't handle ${user}'s stupidity, so they shot them`,
  `${user} died while climbing the wall of China`,
  `${user} died while *robbing* a bank`,
  `${user} died while studying history`,
  `${killer} sat on ${user} killing them`,
  `${killer} slapped ${user}.. rip`,
  `${user} is just too weak to handle this`,
  `Necro sat on ${user}, the other sadly *suffocated*`,
  `Necro slapped  ${user}.. rip`,
  `${killer} crushes ${user} with a microwave`,
  `${user} starved to death`,
  `Sorry ${killer}, ${user} seems really innocent`,
  `${user} seems too nice, I can't `,
  `${user} got hit by a car `,
];

module.exports = {
  name: "kill",
  description: "Kill another user(is for fun)",
  usage: "<@user>",
  async execute(message) {
    const target = message.mentions.users.first();
    if (!target) return message.channel.send("Wow, that was great..But who do I kill?");
    if (target.id === message.author.id) return message.channel.send("Are you Ok?");
    return message.channel.send(random(deaths(message.author.username, target.username)));
  },
};
