# Lovense Dashboard

Interface web statique (GitHub Pages) pour contrôler des appareils Lovense via une API configurable.

## Utilisation

1. Active **GitHub Pages** sur ce dépôt (Settings → Pages → Deploy from a branch → `main` / `/ (root)`).
2. Ouvre la page publiée.
3. Dans la section **Configuration**, renseigne l'URL de base de ton API.
4. Clique sur **Tester la connexion** pour vérifier que l'API répond.
5. Utilise les boutons de contrôle ou la section **Requête personnalisée**.

La configuration (URL, jeton, ID d'appareil) est enregistrée uniquement dans le `localStorage` de ton navigateur.

## Brancher ton API

L'API sera fournie ultérieurement. Le point d'intégration est centralisé dans [`app.js`](./app.js) :

- **`buildRequest(action, payload)`** : définit la méthode, le chemin et le corps JSON envoyés pour chaque action (`vibrate`, `stop`, `pattern`, `battery`, `status`, `info`, etc.).
- **`buildHeaders(hasBody)`** : définit les en-têtes HTTP (authentification, etc.).

Par défaut, l'adaptateur envoie :

```http
POST /command
Content-Type: application/json
Authorization: Bearer <token>   (si renseigné)

{
  "action": "vibrate",
  "intensity": 5,
  "deviceId": "..."
}
```

Les actions de lecture (`battery`, `status`, `info`) sont envoyées en `GET /<action>?deviceId=...` par défaut. Adapte ces chemins selon ton API réelle.

## Développement local

C'est un site statique, sans build. Ouvre simplement `index.html` dans un navigateur, ou sers le dossier avec n'importe quel serveur statique :

```bash
python3 -m http.server 8080
```

Puis ouvre <http://localhost:8080>.

## Note CORS

Si l'API est hébergée sur une autre origine, elle devra autoriser les requêtes depuis l'origine GitHub Pages (en-têtes CORS).
