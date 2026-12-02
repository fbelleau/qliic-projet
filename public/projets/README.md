# Fichiers JSON par projet (`public/projets/`)

Chaque projet possède son propre fichier JSON chargé automatiquement au démarrage du site :

- `proj-1.json`
- `noel.json`
- `qliic-base.json`
- `dht-oled.json`
- `proj-5.json` à `proj-12.json`

## Enregistrement et publication sur GitHub

1. Modifiez un projet dans l’application (titre, description HTML, images, tableau de câblage, étapes).
2. Cliquez sur **Exporter `<projet>.json`** : le fichier est enregistré automatiquement dans `public/projets/<projet>.json` (et téléchargé localement).
3. Lors de votre prochain envoi vers GitHub, ces fichiers dans `public/projets/` sont transférés dans le dépôt et publiés sur GitHub Pages.
