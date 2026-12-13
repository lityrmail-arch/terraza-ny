#!/usr/bin/env bash
# Empaqueta la web (ya publicada en HTTPS) como APK para Meta Quest con Bubblewrap.
# Uso:  ./compilar-apk.sh https://TU-SITIO.netlify.app
set -euo pipefail
URL="${1:?Falta la URL https de la web publicada (la carpeta terraza-ny subida a Netlify/GitHub Pages)}"

command -v node >/dev/null || { echo "Falta Node.js 18 o superior"; exit 1; }
[ "$(node -p 'process.versions.node.split(".")[0]')" -ge 18 ] || { echo "Node debe ser 18 o superior"; exit 1; }
command -v bubblewrap >/dev/null || npm install --global @meta-quest/bubblewrap-cli

mkdir -p build && cd build
echo ">> Cuando pregunte:"
echo "   App mode      -> 2D   (la web tiene su propio menú y botón «Entrar en VR»)"
echo "   Package ID    -> p. ej. com.lytir.terrazany   (guárdalo: las actualizaciones lo reutilizan)"
echo "   Display mode  -> standalone, orientation landscape"
echo "   Horizon Billing -> No"
echo "   Signing key   -> crea una nueva y GUARDA el keystore y las contraseñas"
bubblewrap init --manifest="$URL/manifest.webmanifest" --metaquest

echo
echo ">> Antes de compilar, edita el build.gradle del módulo app:"
echo "   - targetSdk = 34   (con //noinspection ExpiredTargetSdkVersion encima)"
echo "   - si aparece jcenter(), cámbialo por mavenCentral()"
read -rp "Pulsa Enter cuando esté hecho… " _

bubblewrap build   # genera app-release-signed.apk

echo
echo ">> Digital Asset Links (imprescindible para que no salga la barra del navegador):"
echo "   1) keytool -list -v -keystore ./android.keystore -alias android   (copia el SHA-256)"
echo "   2) bubblewrap fingerprint add <SHA-256>"
echo "   3) sube el assetlinks.json generado a  $URL/.well-known/assetlinks.json"
echo "   4) instala:  adb install app-release-signed.apk"
echo "   La app aparece en la biblioteca de la Quest → Orígenes desconocidos."
