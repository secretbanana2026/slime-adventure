# Slime Adventure

A cozy browser game about collecting, leveling, and exploring with a tiny slime companion.

## Features

- Generated unique usernames
- Automatic local saves in the browser
- Five adventure zones
- Turn-based slime battles
- XP, leveling, HP, and potions
- Unlockable slime skins
- Responsive interface

## Play

Open `index.html` directly in a browser, or serve the folder with a local web server:

```bash
python3 -m http.server 8080
```

Then visit `http://localhost:8080`.

## Save information

Progress is stored locally using `localStorage`. Your generated username is the key used to continue your saved adventure in the same browser. Clearing browser data removes the save.

## License

MIT
