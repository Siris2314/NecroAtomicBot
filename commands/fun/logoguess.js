const icons = require("simple-icons");
const { guessGame } = require("../../classes/guess");
const { logo } = require("../../classes/memes");
const { random } = require("../../classes/util");

// Well-known brands from the simple-icons package. Names that the package drops later are skipped.
const BRANDS = (
  "youtube spotify netflix facebook instagram whatsapp telegram discord twitch reddit github apple android samsung sony nike " +
  "adidas puma mcdonalds burgerking starbucks kfc cocacola toyota honda bmw audi tesla ford ferrari porsche volkswagen nissan " +
  "hyundai kia mazda subaru chevrolet lamborghini playstation steam epicgames ea ubisoft riotgames valorant leagueoflegends " +
  "roblox unity unrealengine paypal visa mastercard airbnb uber lyft ebay tiktok snapchat pinterest soundcloud wikipedia " +
  "firefox googlechrome opera dropbox zoom nvidia intel amd asus dell hp lenovo lg panasonic bosch duolingo shell nasa spacex " +
  "google gmail googlemaps googledrive tinder shopify wordpress python javascript docker"
).split(" ").map((slug) => icons[`si${slug[0].toUpperCase()}${slug.slice(1)}`]).filter(Boolean);

module.exports = {
  name: "logoguess",
  description: "Starts a logo guessing game",
  async execute(message) {
    const brand = random(BRANDS);
    await guessGame(message, { title: "Whose logo is this?", answers: [brand.title, brand.slug], image: await logo(brand) });
  },
};
