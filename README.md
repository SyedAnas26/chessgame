# LiChessPro

A Java 8 / Servlet chess app with Stockfish games, live friend matches, game history, and PGN replay. The v2 update keeps the existing Tomcat deployment model while improving build portability, account storage, database access, multiplayer admission, clock handling, request error handling, PGN uploads, and the responsive play and home screens.

## Requirements

- Java 8 or newer
- Apache Tomcat 9
- MySQL 8.0+
- Ant 1.8.1 or newer

## Database setup

For a new database, run `src/queries.sql`. To upgrade a prior installation, back up the database, review and run `src/v2-migration.sql`, and resolve any duplicate usernames, challenge tokens, game IDs, or move numbers first. The migration is a one-time script.

The server reads database settings from environment variables:

```sh
export CHESS_DB_URL='jdbc:mysql://localhost:3306/chessgame_database?serverTimezone=UTC'
export CHESS_DB_USER='your-app-user'
export CHESS_DB_PASSWORD='your-app-password'
```

Use a dedicated MySQL account with only the permissions this application needs. Use TLS in production and supply the appropriate JDBC URL options for your MySQL deployment.

## Build and deploy

```sh
ant clean dist
```

The portable build creates `build/dist/ROOT.war`. Copy it to Tomcat’s `webapps/ROOT.war` and restart Tomcat. The build includes the platform-specific Stockfish executable under `WEB-INF/engine/stockfish`; if you manage the engine separately, set `CHESS_STOCKFISH_PATH` to its executable path. The engine must be executable by the Tomcat account.

The application expects to run at the root context (`/`) because its page and API paths are root-relative.

## Run it locally

Tomcat 9 is required. The Homebrew Tomcat formula is Tomcat 11, which cannot run this application. After `src/queries.sql` and the environment variables above are in place:

```sh
ant clean dist
```

Copy `build/dist/ROOT.war` to Tomcat 9’s `webapps/ROOT.war`, export the database variables, and start Tomcat. Open `http://127.0.0.1:8080/`.

## Main flows

- Play the computer: `POST /diff`, then `/vs?mode=computer...`
- Create/join a friend match: `/createChallenge`, `/joinGame`, WebSocket `/socket/...`
- Save moves and report status: `/storeMove`, `/gamestatus`
- Review a game or upload PGN: `/getHistory`, `/nextMove`, `/upload`

## Notes

`src/queries.sql` is the clean v2 schema. `src/v2-migration.sql` upgrades an older database; do not run both against the same database. Existing binary archives (`ROOT.war`, `chess.jar`) are historical builds. Build the current app from source with Ant.
