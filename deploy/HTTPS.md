# Mettre les jeux en HTTPS sur un domaine

## Où on en est (5 déc. 2026)
- **Drift it** (palm-coast-drift) : déjà en HTTPS sur `https://driftit.online`. Caddy tourne sur le VPS
  Hostinger (id 1812161) et renvoie vers le port 8780. Rien à faire.
- **Bizee Brain** : servi en HTTP seulement, sur le port 8781 du même VPS, sans domaine.

Le plus simple est donc d'ajouter Bizee Brain au Caddy qui existe déjà. Pas besoin de nginx + certbot :
Caddy demande et renouvelle les certificats Let's Encrypt tout seul.

## Plan A : même VPS, sous-domaine gratuit (recommandé)
1. **DNS** (chez le registrar de driftit.online, ou dans le panneau DNS Hostinger) :
   ajouter un enregistrement `A`, nom `bizee`, valeur = IP publique du VPS, TTL 300.
   Si le VPS a une IPv6, ajouter aussi un `AAAA`. Vérifier : `dig +short bizee.driftit.online`.
2. **Caddy** (sur le VPS) : ajouter à `/etc/caddy/Caddyfile` le bloc `bizee…` de
   [`Caddyfile.example`](Caddyfile.example), sans toucher au bloc driftit.online existant. Puis :
   ```sh
   sudo caddy validate --config /etc/caddy/Caddyfile
   sudo systemctl reload caddy
   ```
3. **Tester** : `curl -I https://bizee.driftit.online/gate.html` doit répondre `200`,
   et `http://` doit rediriger vers `https://`.
4. **Fermer l'accès direct** : une fois le domaine OK, dans `deploy/docker-compose.yml`, passer
   `ports: ["8781:80"]` à `ports: ["127.0.0.1:8781:80"]` puis redéployer. Le jeu n'est alors plus
   joignable via `IP:8781`, seulement via HTTPS. (Même chose possible pour Drift it sur 8780.)
   Pare-feu : seuls 22, 80 et 443 ouverts (`ufw allow 22,80,443/tcp`).
5. **Cookie du code d'accès** : avec HTTPS, ajouter `; Secure` au cookie `bbkey` dans `gate.html`.

Avec un domaine à part (ex. `bizeebrain.com`) : même chose, sauf qu'on l'achète d'abord et que
l'enregistrement `A` est sur `@` (et `www` si voulu).

## Plan B : nouveau VPS pour les deux jeux
À faire seulement si on veut séparer ou changer de machine. Ordre pour ne rien casser :
1. Créer le VPS (Ubuntu 24.04 LTS, 1 vCPU / 2 Go suffit), clé SSH, pas de mot de passe root.
2. Installer Docker + compose et Caddy (paquet officiel `caddy`), pare-feu 22/80/443.
3. Déployer les deux projets Docker comme aujourd'hui :
   `bizee-brain` avec `deploy/docker-compose.yml` (+ `BB_GATE_HASH` dans l'environnement),
   `palm-coast-drift` avec `docs/docker-compose.deploy.yml` (+ `ACCESS_CODES`, puis recoller le
   jeton GitHub en lecture sur `/owner.html`).
4. **Sauvegardes Drift it** : sur l'ancien VPS,
   `docker run --rm -v palm-coast-drift_saves:/d -v "$PWD":/b alpine tar czf /b/saves.tgz -C /d .`,
   copier `saves.tgz` sur le nouveau, restaurer dans le volume avant de lancer `relay`.
5. Mettre le `Caddyfile.example` complet dans `/etc/caddy/Caddyfile`.
6. Baisser le TTL DNS à 300 la veille, puis basculer les `A` vers la nouvelle IP.
   Caddy obtient les certificats dès que le DNS pointe sur lui.
7. Garder l'ancien VPS quelques jours avant de le supprimer.

## Ce que David doit fournir
- Le nom voulu pour Bizee Brain (sous-domaine de driftit.online ou nouveau domaine).
- Un accès SSH au VPS (ou le faire soi-même avec ce guide). Aucun secret dans le chat.
