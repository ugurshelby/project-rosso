# OPEN

Açık geliştirme işi yok (2026-12-04).

## Sahibin tek seferlik manuel adımları
- [ ] `YEDEK_PAROLA` sırrını `ugurshelby/project-rosso` GitHub Secrets'a ekle (`gh secret set YEDEK_PAROLA -R ugurshelby/project-rosso`) — aylık şifreli DB yedeği bu parola ile şifrelenir (parolayı şifre yöneticisinde sakla).
- [ ] Onayın sonrası eski özel `ugurshelby/rosso-worker` GitHub reposu hâlâ duruyor; istersen `gh repo delete ugurshelby/rosso-worker --yes` ile sil.
- [ ] Yeni deploy sonrasında Ayarlar → **Token ve Yenileme Hatırlatıcıları** bölümünden token/alan adı/Spotify Premium bitiş tarihlerini gir ve **"Test Hatırlatma Maili Gönder"** düğmesiyle e-postanın geldiğini doğrula.
