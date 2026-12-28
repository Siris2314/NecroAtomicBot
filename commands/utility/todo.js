const { EmbedBuilder } = require("discord.js");
const Todo = require("../../schemas/todo");
const { truncate } = require("../../classes/util");

const MAX_ITEMS = 100;

module.exports = {
  name: "todo",
  description: "Todo List",
  usage: "<add, remove, list or clear> [items]",
  async execute(message, args) {
    const [action, ...rest] = args;
    const key = { userID: message.author.id };
    const items = rest.join(" ").split(",").map((item) => truncate(item.trim(), 200)).filter(Boolean);
    const todos = (await Todo.findOne(key).lean())?.todos ?? [];

    switch (action?.toLowerCase()) {
      case "add":
        if (!items.length) return message.channel.send("Item needs to be specified");
        if (todos.length + items.length > MAX_ITEMS) return message.channel.send(`Your list can have up to ${MAX_ITEMS} items`);
        await Todo.updateOne(key, { $push: { todos: { $each: items } } }, { upsert: true });
        return message.channel.send(items.length > 1 ? "Items have been added" : "Item has been added");
      case "remove": {
        if (!items.length) return message.channel.send("Item needs to be specified");
        // An item can be named by its number in the list or by its text.
        const removed = todos.filter((todo, i) => items.some((item) => item === String(i + 1) || item.toLowerCase() === todo.toLowerCase()));
        if (!removed.length) return message.channel.send("That item is not on your list");
        await Todo.updateOne(key, { $pullAll: { todos: removed } });
        return message.channel.send("Item has been removed");
      }
      case "list":
        if (!todos.length) return message.channel.send("Your To-Do List is empty");
        return message.channel.send({
          embeds: [new EmbedBuilder().setTitle("TODOs List:").setColor("#CCCCFF").setDescription(truncate(todos.map((todo, i) => `${i + 1}. ${todo}`).join("\n"), 4096))],
        });
      case "clear":
        await Todo.deleteMany(key);
        return message.channel.send("Your To-Do List has been erased");
      default:
        return message.channel.send({
          embeds: [
            new EmbedBuilder()
              .setTitle("ToDo System")
              .setDescription("Welcome To My To Do System, a system made for your daily lazy needs, below is a small guide for this system")
              .addFields(
                { name: "Adding Items to List", value: "Usage: todo add <item>, <item>" },
                { name: "Removing Items from List", value: "Usage: todo remove <item or its number>" },
                { name: "Listing Your Items", value: "Usage: todo list" },
                { name: "Removing All Items", value: "Usage: todo clear" }
              )
              .setColor("#CCCCFF"),
          ],
        });
    }
  },
};
