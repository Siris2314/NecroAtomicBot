const { EmbedBuilder, ApplicationCommandOptionType } = require("discord.js");
const Schema = require('../../schemas/custom-welcome.js')
const { loadImage } = require('../../classes/canvas');
const { welcomeCard } = require('../../classes/welcome');

module.exports = {
    name:'welcomebanner',
    description:'Sets a custom welcome banner system in the server',
    permission:"Administrator",
    options:[
        {
            name:'choice',
            description:'Turn on or off the welcome banner system.',
            type:ApplicationCommandOptionType.String,
            required: true,
            choices: [
                {
                  name: "enable",
                  value: "enable",
                },
                {
                  name: "disable",
                  value: "disable",
                },
              ],
        },
        {
            name:'channel',
            description:'The channel to send the welcome banner to.',
            type:ApplicationCommandOptionType.Channel,
            required: true
        },
        {
            name:'background',
            description:'Direct link to the background image of the welcome banner.',
            type:ApplicationCommandOptionType.String,
            required: true

        },
        {
            name: 'greetings',
            description:'The Greeting Message On The Banner',
            type:ApplicationCommandOptionType.String,
            required: true
        },
        {
            name:'message',
            description:'The Message Below The Banner',
            type:ApplicationCommandOptionType.String,
            required: false
        },
        {
            name:'greetcolor',
            description:'The Hex Color Of The Greeting Message',
            type:ApplicationCommandOptionType.String,
            required: false
        },
        {
            name:'namecolor',
            description:'The Hex Color Of The Username',
            type:ApplicationCommandOptionType.String,
            required: false
        },
        {
            name:'avatarcolor',
            description:'The Hex Color Of The Avatar',
            type:ApplicationCommandOptionType.String,
            required: false
        },
        {
            name:'messagecolor',
            description:'The Hex Color Of The Message',
            type:ApplicationCommandOptionType.String,
            required: false
        },
        {
            name:'font',
            description:'The Font Of The Message',
            type:ApplicationCommandOptionType.String,
            required: false,
            choices: ['poppins', 'gotham', 'nexa', 'roboto'].map((name) => ({ name, value: name })),
        }
    ],
    run: async (client, interaction) => {
        const { options } = interaction;
        const key = { Guild: interaction.guild.id };
        if (options.getString('choice') === 'disable') {
            const { deletedCount } = await Schema.deleteMany(key);
            return interaction.followUp(`Welcome Banner System ${deletedCount ? 'Has Been' : 'Already'} Disabled`);
        }

        const background = options.getString('background');
        const channel = options.getChannel('channel');
        try {
            await loadImage(background);
        } catch {
            return interaction.followUp('I could not open the background. Please give a direct link to a picture.');
        }
        const settings = {
            Channel: channel.id,
            Background: background,
            Greeting: options.getString('greetings'),
            Message: options.getString('message'),
            GreetingColor: options.getString('greetcolor'),
            NameColor: options.getString('namecolor'),
            AvatarColor: options.getString('avatarcolor'),
            messageColor: options.getString('messagecolor'),
            font: options.getString('font'),
        };
        await Schema.updateOne(key, { $set: settings }, { upsert: true });
        await interaction.followUp({
            embeds: [
                new EmbedBuilder()
                    .setTitle('Welcome Banner System Enabled')
                    .setDescription(`Welcome Banner System Has Been Enabled In ${channel}. This is how it looks:`)
                    .setColor(client.color.aquamarine)
                    .setImage('attachment://banner.png'),
            ],
            files: [{ attachment: await welcomeCard(interaction.member, settings), name: 'banner.png' }],
        });
    }
}
