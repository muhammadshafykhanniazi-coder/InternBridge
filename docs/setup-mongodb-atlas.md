# Setting up MongoDB Atlas (free cloud database)

Your laptop already runs a local MongoDB, and the tests keep using that. Atlas is a free MongoDB in the cloud. It's useful when the app has to run somewhere other than your laptop, for example for the demo or for hosting.

## 1. Create the free cluster

1. Go to https://www.mongodb.com/cloud/atlas/register and sign up. A Google account works.
2. Create a **project** called `InternBridge`.
3. Click **Create** for a cluster and choose the **Free** tier.
   - Provider: any.
   - Region: the one nearest to you, for example Mumbai or Bahrain.
   - Name: `Cluster0`.
4. Wait a minute or two until the cluster shows as ready.

## 2. Create a database user

This is the username and password the **app** uses. It's not your Atlas login.

1. Left menu: **Security > Database Access > Add New Database User**.
2. Authentication method: **Password**.
   - Username: `internbridge_app`.
   - Password: click **Autogenerate** and copy it somewhere safe. Use letters and numbers only. Symbols like `@ : / ? #` break the connection string.
3. Built-in role: **Read and write to any database**.
4. Click **Add User**.

## 3. Allow your computer to connect

1. Left menu: **Security > Network Access > Add IP Address**.
2. Click **Add Current IP Address**, then **Confirm**.
   - Your home IP can change. If the app suddenly can't connect, add your IP again.
   - For a quick demo from anywhere you can use `0.0.0.0/0` (allow all). Remove it afterwards, because then only the password protects the data.

## 4. Get the connection string

1. Go to **Database > Clusters**, click **Connect** on Cluster0, and choose **Drivers** (Node.js).
2. Copy the string. It looks like this:
   ```
   mongodb+srv://internbridge_app:<db_password>@cluster0.abcde.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0
   ```
3. Make two changes:
   - Replace `<db_password>` with the real password (no `< >`).
   - Add the database name `internbridge` right after `.net/` and before the `?`:
   ```
   mongodb+srv://internbridge_app:Abc123xyz@cluster0.abcde.mongodb.net/internbridge?retryWrites=true&w=majority&appName=Cluster0
   ```

## 5. Point the server at Atlas

Open `server\.env`. Put `#` in front of the old line to keep it for later, and add the new one:
```
# MONGODB_URI=mongodb://127.0.0.1:27017/internbridge
MONGODB_URI=mongodb+srv://internbridge_app:Abc123xyz@cluster0.abcde.mongodb.net/internbridge?retryWrites=true&w=majority&appName=Cluster0
```
Never commit `.env`. It's already in `.gitignore`.

## 6. Fill the new database and start

```
cd "C:\Users\mark 1\InternBridge\server"
npm run seed:demo
npm run dev
```
`seed:demo` prints `Seeded cluster0-shard-... / database "internbridge"` and the demo accounts. The server prints `MongoDB connected: ... / database "internbridge"`, so you can always see whether you're on Atlas or local.

To start the Atlas database from scratch later, run `npm run db:reset` and then `npm run seed:demo`.

In Atlas, **Database > Browse Collections** now shows `users`, `submissions` and the other collections.

## Tests

The tests don't use Atlas. `npm test` and `npm run test:api:local` still use your local MongoDB, each in a throwaway database. Keep the local MongoDB service installed.

## Common errors

| Message | Fix |
| --- | --- |
| `bad auth : authentication failed` | Wrong username or password in the string, or the `< >` were left in. Reset the password in Database Access. |
| `Could not connect to any servers` / timeout | Your IP isn't in Network Access. Add it again (step 3). Some university Wi-Fi blocks port 27017, so try your phone's hotspot. |
| `querySrv ECONNREFUSED` or `querySrv ENOTFOUND` | Node on Windows could not do the DNS lookup that `mongodb+srv` needs. Fixed: the server now asks 8.8.8.8 and 1.1.1.1 for Atlas addresses. If your network blocks those, set `DNS_SERVERS=` in `.env` to servers that work, or use the standard connection string (see below). Also check for typos in the cluster address. |
| Data appears in a database called `test` | You forgot `/internbridge` before the `?` (step 4). |
| `npm run db:reset` says not authorized | Fixed: it now empties every collection when the Atlas user can't drop the whole database. |

## Fallback: the standard (non-SRV) connection string

If `mongodb+srv` still won't connect, use the long form, which needs no SRV lookup.

1. In Atlas: **Connect > Drivers**. Under the driver **version** list, pick the oldest Node.js version offered, for example "2.2.12 or later". The string then starts with `mongodb://` and lists three hosts.
2. It looks like this:
   ```
   mongodb://internbridge_app:<db_password>@cluster0-shard-00-00.abcde.mongodb.net:27017,cluster0-shard-00-01.abcde.mongodb.net:27017,cluster0-shard-00-02.abcde.mongodb.net:27017/?ssl=true&replicaSet=atlas-xxxxxx-shard-0&authSource=admin&retryWrites=true&w=majority
   ```
3. As before, put in the password and add `internbridge` after the last `/` and before the `?` (`...:27017/internbridge?ssl=true...`). Then use it as `MONGODB_URI` in `server\.env`.
