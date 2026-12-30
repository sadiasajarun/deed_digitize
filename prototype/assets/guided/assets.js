/* Demonstration scans: packaged checksums, asset version and region overrides (fictional pages only).
 *
 * Asset version 2026-12-24a: the 8 pages of deed 1254/1985 and the pages of 1255/1985 and 1256/1985 were re-drawn as a
 * font-derived handwriting SIMULATION (not real handwriting) and served under the same URLs; new practice specimens
 * were added under /demo-assets/cases/. Everything here is data that the bundle reads at call time:
 *   1. L.files.publicSha  - packaged SHA-256 of every replaced or added scan (computed from the bytes shipped here).
 *   2. L.fixtures.OCR_RECORDED - a recorded OCR run is only valid for the exact bytes it ran on, so entries whose
 *      scan was replaced are removed (the printed test page and its recorded result are unchanged and stay).
 *   3. L.fixtures.DEED_PAGES / SIMULATED_OCR_1254 - highlight regions re-measured on the new 1254 page images.
 *   4. L.assets - version, before/after checksums and a stale-session check for saved records.
 */
(function () {
  'use strict';
  var VERSION = '2026-12-24a';
  window.LRMAP_ASSET_VERSION = VERSION;
  var L = window.LRMAP;
  if (!L) return;
  var publicSha = L.files.publicSha;

  /* Replaced scans (same URL, new bytes): [checksum before 2026-12-24a, checksum now]. */
  var REPLACED = {
    "/demo-assets/deeds/1254-1985/page-01.jpg": ["16cea95888badfe9ff45cea5ddec894b9e95966a1d6777780ea37ab8950122e3", "fd8f0585fca2369497b0d4dbfaa1101c79b9d781dae38e95b378fdc1f1e3965c"],
    "/demo-assets/deeds/1254-1985/page-02.jpg": ["936082fff2295e6687c3de7e5719360d0081fb748e77a68e2bdf1c11a7af6a64", "177eba676f61a098f4086b583c5eb612f2f4a8008b13472c56676f730acc4cea"],
    "/demo-assets/deeds/1254-1985/page-03.jpg": ["3769d513d9b1daddabd5785615d97e65f39b5ac4043284624a4302d473dcff22", "e88b0b124dd4e79bf7536aba8010861f1fdea1841bbc63068db89648ce1dd7c5"],
    "/demo-assets/deeds/1254-1985/page-04.jpg": ["4caf45dba53749deb6d65706494330952fa2f07fd846b6a210df878153c16884", "d59c0601cd907cf85c1ad50598f084a6890aa1ec3970632e06621b9ec022270b"],
    "/demo-assets/deeds/1254-1985/page-05.jpg": ["d2c742ff88727d2df3165be892f8e0ce891815b0c35b152a41a0f327238b73cb", "a760a480792554f0b02d9fbd4343cf2d12bc72104405ac0aefa7f0689846c713"],
    "/demo-assets/deeds/1254-1985/page-06.jpg": ["3e7feb7aba09faca00f72b6bc5605720d67ccbc527d968135c23deab06906cce", "ede1a7a5030d3bfb8539d99bc5eae519951585d4482e6372e70e212adedf8397"],
    "/demo-assets/deeds/1254-1985/page-07.jpg": ["fbbc73708e8a8efe5eacebe04589a6e010e96d5cf57feaa637f55b70946b9cce", "0e7312688c6c7e5199c9e7a206c2ff34bee39394f640a0cadfc71571840b02cd"],
    "/demo-assets/deeds/1254-1985/page-08.jpg": ["8c22834a8b339ab023670954c930ee102c19b9e3a36b827db21a980f1c51b0ae", "d2e1ecee5d97a817745c8097a6ef66f9cec5189051261fa391bb48e432800623"],
    "/demo-assets/deeds/1255-1985/page-01.jpg": ["6add81f943151edee417d6e10e4462ce87f09711116e07dfc619d96713b7825d", "b51532a837749e157fd7707c8b15e0d2cb299f2bba1aaa945c7e3ba739b0ee8c"],
    "/demo-assets/deeds/1255-1985/page-02.jpg": ["bca9f34d657087665c9964d021f8bc80d3fe953ba48414882f128b52010a8e9b", "dab306efb62516aff3f68c318ca11dd373392eccb343b407ab3a493a286455c1"],
    "/demo-assets/deeds/1255-1985/page-03.jpg": ["f4540d415f7ec2b62439c59f53972826e169abadfaa72302d8a13789d997b4c3", "e3b727871be17a076bd4664da6ef121db963a2e7aa466fe5bc160c10e8647d73"],
    "/demo-assets/deeds/1255-1985/page-04.jpg": ["412af4c04302f38aa91b54cd9ae8c99ab69243849e1440d30fe3e7d979c849c1", "0f7149d8576182dcec64b3161cafaaa1a072829e429e72eefa00bccf9474a4fb"],
    "/demo-assets/deeds/1255-1985/page-05.jpg": ["2ef985ed36eb93bfbd0d445252b76a2c246b730b49964e46f296096708d3bfc2", "a23ca9404f865d9e0a676e7b895f0f05aa93bd2bea58e8415a24223a51f510f7"],
    "/demo-assets/deeds/1255-1985/page-06.jpg": ["3fa5c6e86eb1cd42a120f868e7f32971a9decd22ebc66bf076d4987f71e552af", "6b066406fca4343d9684e87fad580d755baaa3740cd5b1e2a990eb66a6f1c2c4"],
    "/demo-assets/deeds/1255-1985/page-07.jpg": ["332993457ae1b7a5a62dfc1d952e570cf28133bb4ea4945452dc17a2b2eb0677", "34858568df3d5a05b36855e67f35e83855527f991e1dc45487ce9aad00c99e11"],
    "/demo-assets/deeds/1256-1985/page-01.jpg": ["ba7a6f7bd3181a4af18e67f7b2fc16b34e5329173611ce930a944c52945c8b6b", "632bbd03395459e049d0d7508c3801d3a918f36bc607fa3101529ab892c287b3"],
    "/demo-assets/deeds/1256-1985/page-02.jpg": ["793e230551e5d6d22f1850eb0ee7bef36040ecd4b7ebb024ce1bd79ea686db75", "d9547be7df8c437f0e39bedf58c5dcd03b1d1cc8881b1730668fa5b4b4a2a492"],
    "/demo-assets/deeds/1256-1985/page-03.jpg": ["afa5510447ea54e8536e031d8f1a9ddeafdceb3610ac6093f05679df2a416360", "8c16569bcf7fdf423dc6565159a0bb42c34eb95cdafce2a328ea28a25211d026"],
    "/demo-assets/deeds/1256-1985/page-04.jpg": ["a67ea868bc2b64092e0a0ccab3dff9ae3c68b5d8ab396ab8f2b45751df2749d5", "4455e7f2924aa406d96b60033a9485d4a9b7ed6c80899ec15accd69ccc02b16d"],
    "/demo-assets/deeds/1256-1985/page-05.jpg": ["eeb9ffcc35e09dd7b87dfa5de728a6c91d0806f60fcafa67b61b98c9c77a0a05", "1b9d9aed5b80550c8a47915cce374c917d84ed394fe66c679cb07220ef66a5ea"],
    "/demo-assets/deeds/1256-1985/page-06.jpg": ["b35958b7c943adeb9b13168b47385a9cc036431d5f1402f70d6b3791e463005d", "7fb6b6695b9ce4578b39d2c620e3836dae93ce923345d2a5a0b18a1863e3e50a"],
    "/demo-assets/deeds/1256-1985/page-07.jpg": ["10cb13f28504e35c3588a0fa156530dbc94a31e6dd3d5d50de18b0ea4cc0c77e", "40c0fe2ae1df3a6f473b3f9efeb8777acef67a974013122a093c8d07e3e359d7"],
    "/demo-assets/deeds/1256-1985/page-08.jpg": ["4f3da71ec051412d8711abf015ccddd03657e7d7941afaf45230c35926aa7df5", "550a03b17a0a394218c9e5a2a3491598ef68d8db6fffeec29e23ad96e8a6d4f7"],
    "/demo-assets/deeds/1256-1985/page-09.jpg": ["dfc29ec274e469eac5a2159a2cf6c0ae0881dedc2ffc16306a87a7e6d1fb6868", "a2a53480a1533b33da4f3125e64617d39acf0a3165b8ef5592e2a15778f28c0b"],
    "/demo-assets/deeds/1256-1985/page-10.jpg": ["d43c93c6886d2eded405d7839123304fb5c9a0af5220c902666ac7d96d7d8337", "6d2ccbe92e22c5a43fbf1e73247fdaecb38332232ee3a847b65429be91bbfc72"]
  };
  /* New scans (practice specimens). Thumbnails are display-only and carry no checksum. */
  var ADDED = {
    "/demo-assets/cases/shared-page-p141.jpg": "b8c082b122329af0d1f0f319b10b2dd894189ee645a428e3b5a9667ff2186933",
    "/demo-assets/cases/damaged-torn-p1.jpg": "0c7a45479fe487b91dfaabbcedb9b4a0042ec5601212ea92e17fad9a13fc41c4",
    "/demo-assets/cases/damaged-severe-p2.jpg": "1d8125abfc176ffe2750e2d7ff1161a9da0b935d1bf89f40a711f29ffcaa6873",
    "/demo-assets/cases/capture-skew-p145.jpg": "ba2fe46f8177730ea208420a4a8996cc5c8adae042a25cda2da325cc8aa49d07",
    "/demo-assets/cases/capture-cropped-p146.jpg": "5f1b742212cdb6d0df3cc64a7978763af632b666447200ea89e3bd0ed4c279b6"
  };
  Object.keys(REPLACED).forEach(function (u) { publicSha[u] = REPLACED[u][1]; });
  Object.keys(ADDED).forEach(function (u) { publicSha[u] = ADDED[u]; });

  /* The bytes each recorded OCR result was produced from. A result is dropped when its scan no longer matches. */
  var RECORDED_ON = {
    "/demo-assets/ocr-sample/printed-test.png": "58a7fc0e9e7771924d8c64844844dd6bc374a290b89bd82b4a9c85e797e54fcc",
    "/demo-assets/deeds/1254-1985/page-01.jpg": "16cea95888badfe9ff45cea5ddec894b9e95966a1d6777780ea37ab8950122e3",
    "/demo-assets/deeds/1254-1985/page-02.jpg": "936082fff2295e6687c3de7e5719360d0081fb748e77a68e2bdf1c11a7af6a64",
    "/demo-assets/deeds/1254-1985/page-03.jpg": "3769d513d9b1daddabd5785615d97e65f39b5ac4043284624a4302d473dcff22",
    "/demo-assets/deeds/1254-1985/page-04.jpg": "4caf45dba53749deb6d65706494330952fa2f07fd846b6a210df878153c16884",
    "/demo-assets/deeds/1254-1985/page-05.jpg": "d2c742ff88727d2df3165be892f8e0ce891815b0c35b152a41a0f327238b73cb",
    "/demo-assets/deeds/1254-1985/page-06.jpg": "3e7feb7aba09faca00f72b6bc5605720d67ccbc527d968135c23deab06906cce",
    "/demo-assets/deeds/1254-1985/page-07.jpg": "fbbc73708e8a8efe5eacebe04589a6e010e96d5cf57feaa637f55b70946b9cce",
    "/demo-assets/deeds/1254-1985/page-08.jpg": "8c22834a8b339ab023670954c930ee102c19b9e3a36b827db21a980f1c51b0ae",
    "/demo-assets/deeds/3201-2010/page-01.jpg": "72c05c7400ebdafdb5b85c32b1e2eda4f5404246947defd68eeb5da5ce84a4fb",
    "/demo-assets/deeds/3201-2010/page-02.jpg": "7e36fae0e8faf6aa9392f6a33e9cff63172c5c5b0fa9ecdfe762190539e496cd",
    "/demo-assets/deeds/3201-2010/page-03.jpg": "b0dbac8a83f3ec7f3964005524a9d9d7df204e7eefd1ace92b82d0f649e47438",
    "/demo-assets/deeds/3201-2010/page-04.jpg": "7bbd60d8489cf1ad4bfb8c958aeccfc678220f8401b98ce94114dac0e77b4ffc",
    "/demo-assets/deeds/3201-2010/page-05.jpg": "bc7b2d01f7a0da92751fce454a78858169ae45d84d20d7fb8071b205224bd502",
    "/demo-assets/deeds/3201-2010/page-06.jpg": "b40d882cf5250d5ef10133c9b8281bfcc036895c42cf108e9ee0c7ad7d9e7a57",
    "/demo-assets/deeds/5420-2025/page-01.jpg": "deaebebc1935122894e3f8b31f9d310cba3884cae44bb0d18afa37d2dfb63298",
    "/demo-assets/deeds/5420-2025/page-02.jpg": "0f3fbb0f8da1b851dc23db872e13500250ca0c2c619d6e883580086f97fa2c28",
    "/demo-assets/deeds/5420-2025/page-03.jpg": "9d2eedda30c2196da15c5bf3a5a0d8a4cfd419d97d063486b8e01cd428c87178",
    "/demo-assets/deeds/5420-2025/page-04.jpg": "ac00c806937dcda18224c4b2923f2c5869cb91ba40ce49f06890da688cb6e0fd",
    "/demo-assets/deeds/5420-2025/page-05.jpg": "9e3c3c392e64c25c4e437be4cc8fefd99cdf1abeb506d9aa1363e881091fe72c",
    "/demo-assets/deeds/5420-2025/page-06.jpg": "52a8e3df89d3b11c0b166592dbea3728583ffa3ac6391583cd9976ca7fd8ce99",
    "/demo-assets/generic/handwritten-a.jpg": "8e33bdb453a02c1e5079749a5ba5d1d56feb7285c055fefb26a323af545b5c40",
    "/demo-assets/generic/printed-a.jpg": "f588e3cdab38c6c1a9f94b1aebf10f2c47a285182a6e84f4a3616232db0009b8",
    "/demo-assets/generic/printed-b.jpg": "cd70ad740383e1ac36a9d39bef12b5b4811264f6319538c5c7fd42185ef3c1bd"
  };
  var dropped = [];
  var rec = L.fixtures && L.fixtures.OCR_RECORDED;
  if (rec) Object.keys(rec).forEach(function (u) {
    if (RECORDED_ON[u] && publicSha[u] !== RECORDED_ON[u]) { delete rec[u]; dropped.push(u); }
  });

  /* Regions (normalised x, y, w, h) measured on the 2026-12-24a images of deed 1254/1985. */
  var DEED_PAGE_REGIONS = {"1": {"deedNumber": {"x": 0.31, "y": 0.2931, "w": 0.1948, "h": 0.0276}, "deedType": {"x": 0.393, "y": 0.3369, "w": 0.1835, "h": 0.0258}, "office": {"x": 0.4647, "y": 0.3748, "w": 0.2539, "h": 0.0334}, "district": {"x": 0.2425, "y": 0.4199, "w": 0.1727, "h": 0.0321}, "bookRef": {"x": 0.143, "y": 0.4613, "w": 0.5132, "h": 0.038}, "executionDate": {"x": 0.428, "y": 0.5072, "w": 0.2222, "h": 0.0327}, "registrationDate": {"x": 0.4105, "y": 0.5477, "w": 0.2136, "h": 0.0314}, "deedValue": {"x": 0.2801, "y": 0.5951, "w": 0.165, "h": 0.0314}, "deedValueWords": {"x": 0.4469, "y": 0.5915, "w": 0.2869, "h": 0.0373}}, "2": {"transferor": {"x": 0.1449, "y": 0.2121, "w": 0.2911, "h": 0.0365}, "transferorFather": {"x": 0.5195, "y": 0.2102, "w": 0.2615, "h": 0.0411}, "transferorAddress": {"x": 0.1404, "y": 0.2572, "w": 0.7728, "h": 0.0332}, "transferee": {"x": 0.1458, "y": 0.3441, "w": 0.2795, "h": 0.036}, "transfereeFather": {"x": 0.511, "y": 0.3482, "w": 0.2805, "h": 0.0318}, "transfereeAddress": {"x": 0.1405, "y": 0.3886, "w": 0.7729, "h": 0.0327}, "acquisition": {"x": 0.2454, "y": 0.5337, "w": 0.3828, "h": 0.0355}}, "3": {"mouza": {"x": 0.2505, "y": 0.2172, "w": 0.1356, "h": 0.0293}, "jlNumber": {"x": 0.5725, "y": 0.2179, "w": 0.0559, "h": 0.0251}, "surveyType": {"x": 0.1413, "y": 0.262, "w": 0.1501, "h": 0.027}, "khatian": {"x": 0.4729, "y": 0.2627, "w": 0.0741, "h": 0.0255}, "dag": {"x": 0.4053, "y": 0.3094, "w": 0.0763, "h": 0.023}, "landClass": {"x": 0.3392, "y": 0.3439, "w": 0.172, "h": 0.0378}, "totalArea": {"x": 0.4068, "y": 0.3909, "w": 0.1963, "h": 0.0276}, "transferredArea": {"x": 0.4662, "y": 0.4339, "w": 0.1757, "h": 0.0281}, "boundaryNorth": {"x": 0.257, "y": 0.5416, "w": 0.3738, "h": 0.0337}, "boundarySouth": {"x": 0.2632, "y": 0.5863, "w": 0.2456, "h": 0.0322}, "boundaryEast": {"x": 0.2263, "y": 0.627, "w": 0.2135, "h": 0.0328}, "boundaryWest": {"x": 0.27, "y": 0.6716, "w": 0.5293, "h": 0.0339}}, "7": {"witnesses": {"x": 0.1444, "y": 0.1673, "w": 0.5336, "h": 0.0816}, "witness1": {"x": 0.196, "y": 0.1673, "w": 0.2921, "h": 0.0393}, "witness2": {"x": 0.1923, "y": 0.2128, "w": 0.2808, "h": 0.0361}, "deedWriter": {"x": 0.3629, "y": 0.2615, "w": 0.3016, "h": 0.0317}}};
  var FIELD_REGIONS = {"deedNumber": {"x": 0.31, "y": 0.2931, "w": 0.1948, "h": 0.0276}, "deedType": {"x": 0.393, "y": 0.3369, "w": 0.1835, "h": 0.0258}, "office": {"x": 0.4647, "y": 0.3748, "w": 0.2539, "h": 0.0334}, "district": {"x": 0.2425, "y": 0.4199, "w": 0.1727, "h": 0.0321}, "bookRef": {"x": 0.143, "y": 0.4613, "w": 0.5132, "h": 0.038}, "executionDate": {"x": 0.428, "y": 0.5072, "w": 0.2222, "h": 0.0327}, "registrationDate": {"x": 0.4105, "y": 0.5477, "w": 0.2136, "h": 0.0314}, "deedValue": {"x": 0.2801, "y": 0.5951, "w": 0.165, "h": 0.0314}, "deedValueWords": {"x": 0.4469, "y": 0.5915, "w": 0.2869, "h": 0.0373}, "transferorName": {"x": 0.1449, "y": 0.2121, "w": 0.2911, "h": 0.0365}, "transferorFather": {"x": 0.5195, "y": 0.2102, "w": 0.2615, "h": 0.0411}, "transferorAddress": {"x": 0.1404, "y": 0.2572, "w": 0.7728, "h": 0.0332}, "transfereeName": {"x": 0.1458, "y": 0.3441, "w": 0.2795, "h": 0.036}, "transfereeFather": {"x": 0.511, "y": 0.3482, "w": 0.2805, "h": 0.0318}, "transfereeAddress": {"x": 0.1405, "y": 0.3886, "w": 0.7729, "h": 0.0327}, "acquisition": {"x": 0.2454, "y": 0.5337, "w": 0.3828, "h": 0.0355}, "mouza": {"x": 0.2505, "y": 0.2172, "w": 0.1356, "h": 0.0293}, "jlNumber": {"x": 0.5725, "y": 0.2179, "w": 0.0559, "h": 0.0251}, "surveyType": {"x": 0.1413, "y": 0.262, "w": 0.1501, "h": 0.027}, "khatian": {"x": 0.4729, "y": 0.2627, "w": 0.0741, "h": 0.0255}, "dag": {"x": 0.4053, "y": 0.3094, "w": 0.0763, "h": 0.023}, "landClass": {"x": 0.3392, "y": 0.3439, "w": 0.172, "h": 0.0378}, "totalArea": {"x": 0.4068, "y": 0.3909, "w": 0.1963, "h": 0.0276}, "transferredArea": {"x": 0.4662, "y": 0.4339, "w": 0.1757, "h": 0.0281}, "boundaryNorth": {"x": 0.257, "y": 0.5416, "w": 0.3738, "h": 0.0337}, "boundarySouth": {"x": 0.2632, "y": 0.5863, "w": 0.2456, "h": 0.0322}, "boundaryEast": {"x": 0.2263, "y": 0.627, "w": 0.2135, "h": 0.0328}, "boundaryWest": {"x": 0.27, "y": 0.6716, "w": 0.5293, "h": 0.0339}, "witness1": {"x": 0.196, "y": 0.1673, "w": 0.2921, "h": 0.0393}, "witness2": {"x": 0.1923, "y": 0.2128, "w": 0.2808, "h": 0.0361}, "deedWriter": {"x": 0.3629, "y": 0.2615, "w": 0.3016, "h": 0.0317}};
  var LOW_WORD_REGIONS = [{"x": 0.4469, "y": 0.5915, "w": 0.169, "h": 0.0363}, {"x": 0.5003, "y": 0.4679, "w": 0.1559, "h": 0.0261}, {"x": 0.5826, "y": 0.2102, "w": 0.1983, "h": 0.0373}, {"x": 0.6065, "y": 0.4487, "w": 0.1519, "h": 0.0321}, {"x": 0.3597, "y": 0.5337, "w": 0.1931, "h": 0.0355}, {"x": 0.4053, "y": 0.3094, "w": 0.0763, "h": 0.023}, {"x": 0.3392, "y": 0.3475, "w": 0.0754, "h": 0.0266}, {"x": 0.3405, "y": 0.5863, "w": 0.085, "h": 0.0302}, {"x": 0.6168, "y": 0.3009, "w": 0.2562, "h": 0.0357}, {"x": 0.4826, "y": 0.4724, "w": 0.1357, "h": 0.0318}, {"x": 0.3342, "y": 0.4325, "w": 0.1618, "h": 0.0269}, {"x": 0.7602, "y": 0.2141, "w": 0.1566, "h": 0.0377}, {"x": 0.8075, "y": 0.3015, "w": 0.108, "h": 0.0288}, {"x": 0.7319, "y": 0.2095, "w": 0.1709, "h": 0.0372}, {"x": 0.2661, "y": 0.2128, "w": 0.138, "h": 0.0361}, {"x": 0.4361, "y": 0.2626, "w": 0.1208, "h": 0.0307}, {"x": 0.4667, "y": 0.112, "w": 0.1438, "h": 0.0432}, {"x": 0.6409, "y": 0.2564, "w": 0.1141, "h": 0.0331}];
  var UNREADABLE_REGIONS = [{"x": 0.5721, "y": 0.2952, "w": 0.2457, "h": 0.0424}, {"x": 0.3403, "y": 0.3512, "w": 0.2194, "h": 0.0495}];
  var fx = L.fixtures || {};
  var pages = fx.DEED_PAGES && fx.DEED_PAGES['1254-1985'];
  if (pages) pages.forEach(function (p) {
    var r = DEED_PAGE_REGIONS[p.page];
    if (r && p.regions) Object.keys(r).forEach(function (k) { if (k in p.regions) p.regions[k] = r[k]; });
  });
  var sim = fx.SIMULATED_OCR_1254;
  if (sim) {
    (sim.fields || []).forEach(function (f) { if (FIELD_REGIONS[f.key]) f.region = FIELD_REGIONS[f.key]; });
    if ((sim.lowConfidenceWords || []).length === LOW_WORD_REGIONS.length) sim.lowConfidenceWords.forEach(function (w, i) { w.region = LOW_WORD_REGIONS[i]; });
    if ((sim.unreadableRegions || []).length === UNREADABLE_REGIONS.length) sim.unreadableRegions.forEach(function (u, i) { u.region = UNREADABLE_REGIONS[i]; });
  }

  /* A saved page is stale when it points at a replaced URL but holds a checksum other than the current one
     (i.e. it was captured from the earlier bytes). Such pages fail the integrity check and no longer bind to the
     1254 simulated OCR, so the presenter should reset the demonstration. */
  function isStalePage(p) {
    return !!(p && REPLACED[p.masterUrl] && p.masterSha256 && p.masterSha256 !== REPLACED[p.masterUrl][1]);
  }
  function scan(list, kind, out) {
    (list || []).forEach(function (x) {
      var cap = x && (x.capture || x);
      ((cap && cap.pages) || []).forEach(function (p) { if (isStalePage(p)) out.push({ kind: kind, id: x.id, url: p.masterUrl }); });
    });
  }
  /** Resolves to the saved pages captured from the earlier bytes (empty when the saved data is current). */
  function findStale() {
    var out = [];
    var repo = L.repo || {};
    var jobs = [];
    try { if (typeof repo.LS === 'function') jobs.push(Promise.resolve(repo.LS()).then(function (b) { scan(b, 'batch', out); })); } catch (e) { /* repository not ready */ }
    try { if (typeof repo.Qd === 'function') jobs.push(Promise.resolve(repo.Qd()).then(function (r) { scan(r, 'deed', out); })); } catch (e) { /* repository not ready */ }
    return Promise.all(jobs.map(function (j) { return j.catch(function () { return null; }); })).then(function () { return out; });
  }
  L.assets = { version: VERSION, replaced: REPLACED, added: ADDED, droppedRecordedOcr: dropped, isStalePage: isStalePage, findStale: findStale };
})();
