# FORGE 24 — Salle Industrielle 3D (Three.js)

Scène web 3D interactive d'une salle de sport industrielle souterraine construite avec **Three.js** et **Vite**, avec exploration 360°, sol en béton scellé à réflexions planaires, équipements instanciés, mascotte robot en blouson cuir (1,05 m), post-traitement cinéma ACES et **mode Construction bloc par bloc (44 s)**.

## Démo en ligne (GitHub Pages)

- Scène complète : `https://lemondenumeriquesoie-crypto.github.io/salle-3d/`
- Mode Construction (assemblage en direct) : `https://lemondenumeriquesoie-crypto.github.io/salle-3d/?build=1`

## Fonctionnalités

- **Sol béton / caoutchouc à réflexions planaires réelles** (`Reflector` HDR + shader Fresnel, rugosité, joints de dilatation et distorsion par normale).
- **Équipements instanciés** : 14 tapis de course industriels à consoles digitales, cages de traction, 7 racks à 3 niveaux chargés de 168 haltères gradués, 5 power racks avec barres olympiques et disques bumper.
- **Mascotte robot (1,05 m)** : blouson bombardier en cuir pleine fleur, fermeture métallique, écusson hexagone orange, casque composite rayé, lunettes d'aviateur à verres ambre, yeux et sourire LED orange.
- **Éclairage & post-traitement cinéma** : bandes LED orange `#FF8C00`, brume sombre légère, Bloom optique contenu, SSAO, DOF 24 mm f/1.8 et tone mapping ACES Filmic sans clignotement.
- **Mode Construction (`?build=1` ou bouton `Construction`)** : assemblage en 8 étapes sur 44 secondes, relançable à tout moment tout en conservant la caméra 360° libre.

## Lancer en local

```bash
npm install
npm run dev
```

Ou compiler pour la production :

```bash
npm run build
npm run preview
```
