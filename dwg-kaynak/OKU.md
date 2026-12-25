# DWG okuyucu
`../dwgoku.js` bu klasördeki `isci.js` ile nasjidwg 0.19.0 (MIT) kütüphanesinden derlenir (duvar yüzeyi: `yuzey.js` + earcut, ISC):

    npm i --ignore-scripts nasjidwg@0.19.0 earcut@3.3.0 esbuild
    npx esbuild isci.js --bundle --minify --format=iife --legal-comments=none --banner:js="$(cat LISANS.txt)" --outfile=../dwgoku.js
