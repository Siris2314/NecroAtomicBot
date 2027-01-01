const { EmbedBuilder } = require("discord.js");
const { getJSON } = require("../../classes/http");

const API = "https://api.coingecko.com/api/v3";

module.exports = {
  name: "crypto",
  description: "Returns Crypto Prices",
  usage: "<currency> <coin>",
  async execute(message, args) {
    const [currency, ...rest] = args.map((arg) => arg.toLowerCase());
    const query = rest.join(" ");
    if (!query) return message.channel.send("Please enter a currency and a coin, for example `usd btc`");
    const { coins } = await getJSON(`${API}/search`, { query: { query } });
    // The biggest coins come first. Small ones sometimes use the name of a big one as their symbol.
    const coin = coins.find(({ symbol, name, id }) => [symbol, name, id].some((text) => text.toLowerCase() === query)) ?? coins[0];
    const [data] = coin ? await getJSON(`${API}/coins/markets`, { query: { vs_currency: currency, ids: coin.id } }).catch(() => []) : [];
    if (!data) return message.channel.send("Please enter in a valid currency/coin");

    const code = currency.toUpperCase();
    const money = (value) => `${(value ?? 0).toLocaleString("en-US", { maximumFractionDigits: 8 })} ${code}`;
    return message.channel.send({
      embeds: [
        new EmbedBuilder()
          .setTitle(`${code} to ${data.symbol.toUpperCase()}`)
          .setURL(`https://www.coingecko.com/en/coins/${data.id}`)
          .setThumbnail(data.image)
          .setDescription(
            [
              `1 ${data.symbol.toUpperCase()} - ${money(data.current_price)}`,
              `Low Price - ${money(data.low_24h)}`,
              `High Price - ${money(data.high_24h)}`,
              `Market Volume - ${money(data.total_volume)}`,
              `Market Cap - ${money(data.market_cap)}`,
              `Percent Change (last 24 hours) - ${(data.price_change_percentage_24h ?? 0).toFixed(2)}%`,
            ].join("\n\n")
          )
          .setColor("Random")
          .setFooter({ text: `${message.author.username} | Data by CoinGecko`, iconURL: message.author.displayAvatarURL() })
          .setTimestamp(),
      ],
    });
  },
};
