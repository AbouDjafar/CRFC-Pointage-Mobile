# CRFC Pointage Mobile

Application mobile Android de pointage du **CRFC** développée avec **React Native**, **Expo** et **Expo Router**.

L'application permet de :

- saisir les retards et absences du jour
- enregistrer les visiteurs
- générer et partager un rapport PDF journalier
- produire des synthèses Excel
- consulter l'historique des rapports
- gérer les employés et certains paramètres locaux

## Stack technique

- `React Native`
- `Expo`
- `Expo Router`
- `TypeScript`
- `AsyncStorage`
- `expo-print`
- `expo-sharing`

## Pré-requis

- `Node.js` 18+ recommandé
- `npm`
- `Expo CLI` via `npx expo`

## Installation

```bash
npm install
```

## Lancement en développement

### Navigateur

```bash
npx expo start --web
```

### Expo / appareil mobile

```bash
npx expo start
```

### Nettoyage du cache Metro

```bash
npx expo start -c
```

## Vérification TypeScript

```bash
npm run typecheck
```

## Build Android via EAS

```bash
eas login
eas build:configure
eas build -p android
```

Pour générer un build de test Android selon le profil configuré :

```bash
eas build -p android --profile preview
```

## Fonctionnalités métier

### Rapport du jour

- création et mise à jour du rapport quotidien
- enregistrement des retardataires avec heure d'arrivée
- enregistrement des absences avec motif
- saisie du nombre de visiteurs
- finalisation et partage du PDF

### Historique

- consultation des rapports existants
- finalisation d'un brouillon
- suppression d'un rapport
- export de synthèse

### Employés

- consultation de la liste des employés
- ajout d'un employé
- activation ou désactivation

### Statistiques

- indicateurs agrégés sur les retards, absences, visiteurs et rapports
- visualisations mobiles de synthèse

## Génération documentaire

### PDF

Le rapport PDF est généré localement sur l'appareil à partir d'un template HTML/CSS embarqué, avec fond administratif CRFC.

### Excel

Les synthèses Excel sont générées localement à partir des données présentes dans l'application.

## Structure du projet

```text
app/          routes et écrans Expo Router
components/   composants réutilisables
constants/    constantes et thèmes
contexts/     état global et sessions locales
hooks/        hooks utilitaires
types/        types TypeScript
utils/        génération PDF/Excel, helpers métier
assets/       images, logos et ressources embarquées
```

## Notes d'exploitation

- les ressources graphiques utilisées par le PDF et le branding sont embarquées dans `assets/images`
- certaines modifications visuelles comme l'icône ou le splash screen nécessitent un **nouveau build** puis une **réinstallation** de l'application
- le comportement navigateur sert surtout au développement ; la cible principale est Android

## Scripts utiles

```bash
npm run start
npm run web
npm run android
npm run typecheck
```

## Licence

Projet interne CRFC.
