# Compilation Android sur Expo.dev

Cette procédure permet de générer **un APK Android** avec **Expo / EAS Build** pour l'application mobile CRFC Pointage.

Projet concerné :

- `C:\Users\Amine\Documents\CRFC Pointage\App Mobile CRFC Pointage`

## 1. Pré-requis

Il faut disposer de :

- `Node.js`
- `npm`
- un compte Expo
- une connexion Internet

Commande pour vérifier Node et npm :

```powershell
node -v
npm -v
```

## 2. Se placer dans le projet

```powershell
cd "C:\Users\Amine\Documents\CRFC Pointage\App Mobile CRFC Pointage"
```

## 3. Installer les dépendances du projet

```powershell
npm.cmd install
```

## 4. Corriger les dépendances Expo si nécessaire

Cette commande réaligne les paquets avec la version Expo du projet :

```powershell
npx expo install --check
```

Si Expo signale un paquet à corriger, exécuter :

```powershell
npx expo install
```

Pour `babel-preset-expo`, utiliser :

```powershell
npx expo install babel-preset-expo
```

## 5. Installer EAS CLI

Commande officielle :

```powershell
npm install -g eas-cli
```

Vérification :

```powershell
eas --version
```

## 6. Se connecter à Expo

```powershell
eas login
```

Vérifier la session :

```powershell
eas whoami
```

## 7. Vérifier la configuration du projet

Le projet est déjà préparé avec :

- `app.json` contenant le package Android `com.crfc.pointage`
- `eas.json` contenant un profil `preview` pour générer un `APK`

Commande utile pour laisser Expo finaliser la config si besoin :

```powershell
eas build:configure
```

## 8. Vérifier que le code compile

```powershell
npm.cmd run typecheck
```

## 9. Lancer un build APK sur Expo.dev

Commande principale :

```powershell
eas build -p android --profile preview
```

Cette commande envoie le projet sur les serveurs Expo et génère un **APK installable**.

## 10. Suivre le build

Après le lancement :

- Expo affiche un lien vers la page du build
- tu peux suivre l’avancement dans le terminal
- tu peux aussi consulter le build sur [expo.dev](https://expo.dev/)

## 11. Télécharger l’APK

Quand le build est terminé :

- ouvrir le lien du build Expo
- télécharger le fichier `.apk`

## 12. Variante production

Si plus tard tu veux générer un build Android de distribution store :

```powershell
eas build -p android --profile production
```

Note :

- `preview` génère ici un **APK**
- `production` génère ici un **AAB**

## 13. Commandes complètes dans l’ordre

```powershell
cd "C:\Users\Amine\Documents\CRFC Pointage\App Mobile CRFC Pointage"
npm.cmd install
npx expo install --check
npx expo install babel-preset-expo
npm install -g eas-cli
eas login
eas whoami
eas build:configure
npm.cmd run typecheck
eas build -p android --profile preview
```

## 14. Commande minimale si tout est déjà installé

```powershell
cd "C:\Users\Amine\Documents\CRFC Pointage\App Mobile CRFC Pointage"
eas build -p android --profile preview
```

## 15. Remarques importantes

- Cette procédure ne nécessite **pas** Android Studio pour construire sur **Expo.dev**
- Android Studio et le SDK Android sont surtout nécessaires pour des builds locaux ou des tests appareil/émulateur locaux
- Pour générer un APK sur les serveurs Expo, `EAS Build` suffit

## 16. Références officielles

- [Create your first build](https://docs.expo.dev/build/setup/)
- [Build APKs for Android Emulators and devices](https://docs.expo.dev/build-reference/apk/)
- [Configuration with eas.json](https://docs.expo.dev/eas/json/)
