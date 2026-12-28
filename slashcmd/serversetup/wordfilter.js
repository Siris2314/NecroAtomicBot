const schema = require('../../schemas/FilterDB')
const { ApplicationCommandOptionType, ChannelType } = require("discord.js");

module.exports = {
    name:'wordfilter',
    description:'Word Filter System',
    permission:"ManageMessages",
    options:[
        {
            name:'clear',
            description:'Clear all words',
            type: ApplicationCommandOptionType.Subcommand,
        },
        {
            name:'list',
            description:'List all words in word filter system',
            type: ApplicationCommandOptionType.Subcommand,
        },
        {
            name:'settings',
            description:'Setup Word Filtering System',
            type:ApplicationCommandOptionType.Subcommand,
            options:[
                {
                    name:"logger",
                    description:"Sets Logging Channel for Word Filter System",
                    type:ApplicationCommandOptionType.Channel,
                    channelTypes:[ChannelType.GuildText],
                    required:true
                }
            ]
        },
        {
            name:'config',
            description:'Configure Word Filter System via Adding or Removing Words',
            type:ApplicationCommandOptionType.Subcommand,
            options:[
                {
                    name:'options',
                    description:'Select an Option',
                    type:ApplicationCommandOptionType.String,
                    required:true,
                    choices:[
                        {
                            name:'add',
                            value:'add'
                        },
                        {
                            name:'remove',
                            value:'remove'
                        }
                    ]
                },
                {
                    name:'word',
                    description:'Word to Add or Remove, can add multiple by separating with a comma',
                    type:ApplicationCommandOptionType.String,
                    required:true
                }


            ],
        }




    ],

      /**
   *
   * @param {Client} client
   * @param {CommandInteraction} interaction
   */


    run: async (client, interaction) => {
        const { guild, options } = interaction;
        const key = { Guild: guild.id };
        /** Saves the list and updates the copy that is used for new messages. */
        const save = async (words) => {
            await schema.updateOne(key, { $set: { Words: words } }, { upsert: true });
            client.filters.set(guild.id, words);
        };
        const current = client.filters.get(guild.id) ?? [];

        switch (options.getSubcommand()) {
            case 'clear':
                await save([]);
                return interaction.followUp('Cleared all words from the filter system');
            case 'list':
                if (!current.length) return interaction.followUp('No words in the filter system');
                return interaction.followUp({
                    content: `${current.length} words are in the filter system`,
                    files: [{ attachment: Buffer.from(current.join('\n')), name: 'word-filter.txt' }],
                });
            case 'settings': {
                const logger = options.getChannel('logger');
                await schema.updateOne(key, { $set: { Log: logger.id } }, { upsert: true });
                client.filtersLog.set(guild.id, logger.id);
                return interaction.followUp(`Added ${logger} as the filter system logging channel`);
            }
            default: {
                const words = [...new Set(options.getString('word').toLowerCase().split(',').map((word) => word.trim()).filter(Boolean))];
                if (options.getString('options') === 'add') {
                    const added = words.filter((word) => !current.includes(word));
                    await save([...current, ...added]);
                    return interaction.followUp(`Added ${added.length} new words to the filter system`);
                }
                const kept = current.filter((word) => !words.includes(word));
                await save(kept);
                return interaction.followUp(`Removed ${current.length - kept.length} words from the filter system`);
            }
        }
    }
}
