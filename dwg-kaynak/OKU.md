# DWG okuyucu
`../dwgoku.js` bu klasördeki `isci.js` ile nasjidwg 0.19.0 (MIT) kütüphanesinden derlenir:

    npm i --ignore-scripts nasjidwg@0.19.0 esbuild
    npx esbuild isci.js --bundle --minify --format=iife --legal-comments=none --banner:js="$(cat LISANS.txt)" --outfile=../dwgoku.js
