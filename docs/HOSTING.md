# Running the bot around the clock for free

The bot has to stay online all the time and send voice over UDP. Most free app hosts put a program to sleep
or give a one-time credit. A small server of your own does not have that problem, so this guide uses:

- **[Option A: Oracle Cloud Always Free](#option-a-oracle-cloud-always-free)**, a free server that stays online.
- **[Option B: your own computer](#option-b-your-own-computer)**, which is free and is blocked by YouTube least often,
  but the bot is offline when the computer is.

Both start with the same step.

## 1. Set up the bot in Discord

1. Open <https://discord.com/developers/applications> and choose your bot, or press **New Application**.
2. On the **Bot** page press **Reset Token** and copy the token. Anyone who has it controls the bot, so keep it secret.
3. On the same page switch on all three **Privileged Gateway Intents**: Presence, Server Members and Message Content.
   The bot cannot log in without them.
4. On the **OAuth2** page, under **URL Generator**, tick `bot` and `applications.commands`, then `Administrator`
   (or only the permissions for the features you use). Open the link at the bottom to add the bot to your server.
   If the bot is already in your server, open the link again so that slash commands are allowed.

## Option A: Oracle Cloud Always Free

What to know first (checked in December 2026, see the [official limits](https://docs.oracle.com/en-us/iaas/Content/FreeTier/resourceref.htm)):

- You get up to 2 Ampere CPUs, 12 GB of memory and 200 GB of disk for free.
- Signing up needs a real credit or debit card to check who you are. Always Free resources are not billed.
- "Out of host capacity" is a common error while creating the server. Try another availability domain, or try again later.
- Oracle may take back a server that it considers idle: for 7 days below 20% of its CPU, network **and** memory.
  The small size below makes that less likely, because the bot and its database use more of the memory.

### Create the server

1. Sign up at <https://www.oracle.com/cloud/free/>. Choose a home region near you, because free servers only exist there.
2. In the console open **Compute > Instances > Create instance**.
3. **Image**: Canonical Ubuntu 24.04. **Shape**: Ampere, `VM.Standard.A1.Flex`, with 1 OCPU and 4 GB of memory.
   Both should be marked "Always Free-eligible".
4. Keep the public IPv4 address, and download the private key under **Add SSH keys**.
5. Press **Create**, wait until it is running, and copy its public IP address.

No ports have to be opened. The bot only makes outgoing connections.

### Install and start the bot

On your computer, connect to the server:

```sh
ssh -i path/to/private.key ubuntu@YOUR_SERVER_IP
```

If ssh complains about the permissions of the key on macOS or Linux, run `chmod 600 path/to/private.key` first.

Then on the server:

```sh
curl -fsSL https://get.docker.com | sudo sh
git clone https://github.com/Siris2314/NecroAtomicBot.git
cd NecroAtomicBot
cp example.env .env
nano .env
```

Fill in `token` and `ownerid`. Leave `mongoPath` empty to use the included database, or put in your existing MongoDB
address to keep your old data. Save with Ctrl+O, Enter, and leave with Ctrl+X. Then start it:

```sh
sudo docker compose up -d --build
sudo docker compose logs -f bot
```

When it works, the log says `Logged in as ...` and `Registered 103 slash commands`. Ctrl+C closes the log, and the bot keeps running.
It starts again by itself after a crash or a restart of the server.

### Everyday commands

Run these in the `NecroAtomicBot` folder.

| What | Command |
| --- | --- |
| See the log | `sudo docker compose logs -f bot` |
| Update to the newest code | `git pull && sudo docker compose up -d --build` |
| Restart after changing `.env` | `sudo docker compose up -d` |
| Stop | `sudo docker compose down` |

Do not add `-v` to `down`: that deletes the database and the recordings.

## Option B: your own computer

With [Docker Desktop](https://www.docker.com/products/docker-desktop/), use the same commands from `git clone` on, without `sudo`.

Without Docker, install [Node.js 22 or newer](https://nodejs.org) and create a free
[MongoDB Atlas](https://www.mongodb.com/atlas) database. Then:

```sh
npm install
# copy example.env to .env and fill in token, mongoPath and ownerid
npm start
```

## Music and YouTube

The bot plays YouTube through [yt-dlp](https://github.com/yt-dlp/yt-dlp), which it downloads and updates by itself.
Spotify does not let bots stream its music, so a Spotify link is looked up and the same song is played from YouTube.
Of a Spotify playlist, the first 100 songs are used.

`/play` also takes an uploaded audio file, a link to one, or a radio station from [radio-browser.info](https://www.radio-browser.info).
These do not depend on YouTube, so an uploaded file is the sure way to play an exact song.

YouTube often refuses servers in data centers, and Oracle is one, with "Sign in to confirm you're not a bot".
The bot then plays the closest match from SoundCloud or Audius and says so. To get YouTube back, you can:

- run the bot at home (option B), or
- give it cookies from a YouTube account. Use a **new throwaway account**, because YouTube may ban accounts used this way.
  Export a `cookies.txt` as [yt-dlp describes](https://github.com/yt-dlp/yt-dlp/wiki/Extractors#exporting-youtube-cookies),
  copy it to the server, and run:

  ```sh
  sudo docker compose cp cookies.txt bot:/data/cookies.txt
  sudo docker compose exec -u root bot chown node:node /data/cookies.txt
  ```

  This needs no restart. Cookies expire, so it may have to be repeated.
  Close the private window after the export and do not use that login again, or the cookies stop working sooner.

## If something does not work

| Log or symptom | Solution |
| --- | --- |
| `The bot token is not valid` | Copy a new token from the developer portal into `.env`. |
| `Discord refused the login` | Switch on the three privileged intents (step 1). |
| Slash commands do not appear | Use the invite link from step 1 again, then restart Discord. |
| A command says it needs a key | That command uses an outside service. `example.env` lists where to get each key. |
| Music joins but stays silent | Update the bot, then check the log for lines with `[music]`. |
