const RELEASE="2.0.3";
const FILES={
  "assets/mark.svg": {
    "bytes": 416,
    "sha256": "80b4b8b1407f7565282f00b35ff5fb92de07c25b6c89db9b2e7ec5e9a4e3c560"
  },
  "assets/studio-2.0.2.css": {
    "bytes": 22854,
    "sha256": "b2b32d51cf8be724f2ab8fedba3e663b5be1eaca1025941e2b51fff83c00aef5"
  },
  "datasets/README.md": {
    "bytes": 2130,
    "sha256": "0e93e590491d6b2690b4e8b83e1c21bf2d794eaeb34f0e20947c955b6fe7fd27"
  },
  "datasets/benchmark-csv/CashFlows.csv": {
    "bytes": 127,
    "sha256": "ced6769c840a3de88d93331e4480bcef61add2424cc249d1966a4f398ccc29db",
    "lf": {
      "bytes": 126,
      "sha256": "3c972995828f3f1ea9a33093f1e645f82640fdebafbf48f102592c9bb538e1e9"
    }
  },
  "datasets/benchmark-csv/Demand.csv": {
    "bytes": 111,
    "sha256": "4f8762da66e38b5a49007432c6679566b97304700ed3c494e848b25fd7f0c1c8",
    "lf": {
      "bytes": 109,
      "sha256": "39c77bfec438cc642bfa169e109434eeb9b1b30ce59019e80f75ce83c3e9f195"
    }
  },
  "datasets/benchmark-csv/Disposal.csv": {
    "bytes": 88,
    "sha256": "ef202ccc3c8b7a931a12cd3e607a6146fef8b81527a2cb9378cb91fdb97b8c9c",
    "lf": {
      "bytes": 87,
      "sha256": "4c4bc015b30ee4ced6afc1b9134c74e635c70f81691701c983de5357918b719b"
    }
  },
  "datasets/benchmark-csv/Facilities.csv": {
    "bytes": 109,
    "sha256": "a91425984f9224216a28700fc2fca2de1b4f5d06171270b91d8a4b795bbd9306",
    "lf": {
      "bytes": 106,
      "sha256": "7671917fece158da6bdec3b72443766fe0260a0935b6afec4bd9417adb05c8fd"
    }
  },
  "datasets/benchmark-csv/Histories.csv": {
    "bytes": 36,
    "sha256": "33438a015e3030eeb1f03266afc6cfb724cebb9a5596885cd26cc5be506ff39b",
    "lf": {
      "bytes": 35,
      "sha256": "410c986a377e79d84c635364ac78178e407deb05236f38eced25192901e1b7ec"
    }
  },
  "datasets/benchmark-csv/Nodes.csv": {
    "bytes": 235,
    "sha256": "31c0075d3e12bd3e8bc0e239122ba238330ae028a715cb88b502c6101b755b7e",
    "lf": {
      "bytes": 230,
      "sha256": "7e0903342a4551d213fabe9911ccaf1e594b5928ae69a48b47f23ec9b96e381d"
    }
  },
  "datasets/benchmark-csv/Overrides.csv": {
    "bytes": 59,
    "sha256": "e95299db0270e957eb8c5a6c32aadf39626ffe6e62b476e61947f3f69f4fac8c",
    "lf": {
      "bytes": 58,
      "sha256": "fdcbfa1bb2a239eaa5e4a0bc633768211218d5f5acaf5ebd1515a406cc1d7571"
    }
  },
  "datasets/benchmark-csv/Periods.csv": {
    "bytes": 74,
    "sha256": "f2fb4b0d8fd21232fe61d969d3484d6caf1b83adc0670fc19f88afb259ea47e0",
    "lf": {
      "bytes": 72,
      "sha256": "02b5e890cf05f58a47b1389dce6ef31baf511ee07bf5679ff7825ea5b04e971f"
    }
  },
  "datasets/benchmark-csv/Products.csv": {
    "bytes": 87,
    "sha256": "cd533fd4e8f4858cefcd0864369d64270f9e104cd1ead605637988b46d506b08",
    "lf": {
      "bytes": 84,
      "sha256": "fc3d939c5f42fd11e83d3fc560d86522a2ff078189dffe71138092f664d544de"
    }
  },
  "datasets/benchmark-csv/Project.csv": {
    "bytes": 724,
    "sha256": "05271d882d180069f91ba7c9370b170b7227ea69ef4622222b11bb69a027a41b",
    "lf": {
      "bytes": 703,
      "sha256": "fa2efcc2c3b23e11decc61f4caada24845e4f16d53517a154b82a504afbc337b"
    }
  },
  "datasets/benchmark-csv/Recipes.csv": {
    "bytes": 203,
    "sha256": "32fe04cc298784bf7d79508a3c0a749a910ab0f95d35f3468cf47c46e2d144f9",
    "lf": {
      "bytes": 198,
      "sha256": "80fbea63085f14f0bbc4028cbc89487cc78ea002cf45d214628590195d9d6c29"
    }
  },
  "datasets/benchmark-csv/Routes.csv": {
    "bytes": 618,
    "sha256": "2d19e9e397f5f098bf9dae01e5533f624d68fe80538b7e747cfca0940bbe9017",
    "lf": {
      "bytes": 613,
      "sha256": "9290e41baf104fbb13663c14f5d3c8317ed25d2633b3bbfdf9637661b9096c38"
    }
  },
  "datasets/benchmark-csv/Scenarios.csv": {
    "bytes": 27,
    "sha256": "7ac28c48688dd64e4e499aa6d81b2e84b65a73fd54098652446afb143ffd8fc7",
    "lf": {
      "bytes": 26,
      "sha256": "2f1a58aef1b60b35dbe5ffa3402eb6a8598afc75637e55b8a9aa17013ea97921"
    }
  },
  "datasets/benchmark-csv/Sources.csv": {
    "bytes": 105,
    "sha256": "b4f7de35b98b0f79c2910d7368eaf6f2592eb7e6a53f28ef7cfb5111c88e4d46",
    "lf": {
      "bytes": 104,
      "sha256": "1802d95a39b7056043bc6e912f03dbd0a04a1b50d9bcfdf096095d54702ea083"
    }
  },
  "datasets/benchmark-csv/Storage.csv": {
    "bytes": 110,
    "sha256": "ea1cfd8f02485abb6ced380fd81103a90ab767c496fb7143a4c56f79add9c827",
    "lf": {
      "bytes": 109,
      "sha256": "98cdcd1cace73570e2e575af3d7770b6fc510f1f802b733bebfc75d90cc6b746"
    }
  },
  "datasets/benchmark-csv/Supply.csv": {
    "bytes": 156,
    "sha256": "dcd5f6f660363ed85f491c4760a029b93d1cc6eb5dd160fd6de595a3d468849e",
    "lf": {
      "bytes": 154,
      "sha256": "5b6f5fc8ff7b5301f6aa482146ae642a711ea48ca3f0a5e4c15dde76e4bf58da"
    }
  },
  "datasets/benchmark-csv/Technologies.csv": {
    "bytes": 350,
    "sha256": "6fdd99ca62eb34d36813781467b9567792b8d3758d5b786a4b86ff603becf926",
    "lf": {
      "bytes": 347,
      "sha256": "e7f2dfbd8f56260053da1d185bdf14b021c8d441e8a272ac46d682d258b05cfa"
    }
  },
  "datasets/benchmark.json": {
    "bytes": 5915,
    "sha256": "a87f8dfde1deca729902118078e3558a08763999b2cf76933de58bb3c4f03ee5"
  },
  "datasets/biomass.json": {
    "bytes": 9579,
    "sha256": "7278ec576493115b6add7dcd74404691edbdec2c396eb1b788633237cd77c12a"
  },
  "datasets/budgeted.json": {
    "bytes": 5910,
    "sha256": "1675e1be8358fc7d36d15da64c11866eae2bcfbc7ae27a05ad6bd3e339f0a1d0"
  },
  "datasets/disruption.json": {
    "bytes": 6300,
    "sha256": "1ba5e3e675258bd785a8dcbd5b113291976c60c207f88e864f8608a796a11909"
  },
  "datasets/energy/README.md": {
    "bytes": 2769,
    "sha256": "759a0c71f5f559dda02d273bb5684df65b363e49fee779f00c978efd46010c52"
  },
  "datasets/energy/ammonia.json": {
    "bytes": 1332,
    "sha256": "c842030ad640af89e953748886b5d87e2b9ef3d8bb2a470c2d66f0c882ff8433"
  },
  "datasets/energy/canberra-power.csv": {
    "bytes": 1105,
    "sha256": "616787bc350522728ec4664e868c203de603d42f43dda824be7c271570b6b029",
    "lf": {
      "bytes": 1056,
      "sha256": "d99f1649b6f8959fd0cbb876a90a3aec763ed291b2463de1199770115f31de66"
    }
  },
  "datasets/energy/canberra.json": {
    "bytes": 6555,
    "sha256": "29061364bc0386b1597c02d00982526e04faafecf6c78919268d614746262b14"
  },
  "datasets/energy/environmental-screening.json": {
    "bytes": 789,
    "sha256": "442436a04b61ce5f45447a957fbd3f56e4663d27c129f9a7470bfd6f42357427"
  },
  "datasets/energy/hydrogen.json": {
    "bytes": 1261,
    "sha256": "48cb15c0bc5f7d027e950f0c0da9dbbae59fcc13fdf12b6b191a6f6f08121ede"
  },
  "datasets/energy/solar-battery.json": {
    "bytes": 939,
    "sha256": "06e8e3424b650a3688d5e6933f970450c7b118aba16644de6100fd1c8f6bbe4b"
  },
  "datasets/energy/wind-line.json": {
    "bytes": 861,
    "sha256": "b6ee6b4a58dfbfc40a54d7128a48f488a005eccc54f3d8047303769a8ed77fe3"
  },
  "datasets/ethanol.json": {
    "bytes": 5557,
    "sha256": "19fe4c5b8b1665e7e0386e00f5677130f150eb5da2de68a3a264db7fa9b96a51"
  },
  "datasets/investment.json": {
    "bytes": 4624,
    "sha256": "bf6552b1381866075e9749f6afb599943a2aca7a5c18cadd650c29736451f333"
  },
  "datasets/multistage.json": {
    "bytes": 10006,
    "sha256": "7666db03a0388d9c40c3ce0c0d65081e766e2cf6f9afbb09d66b93dec37b7e9a"
  },
  "datasets/pareto.json": {
    "bytes": 5899,
    "sha256": "affb40946f2c43436d352f374b99051be6e41bc6b7d79311699ba62e05b43fe9"
  },
  "datasets/saf.json": {
    "bytes": 5449,
    "sha256": "07b7897399d2a96dfffa61681c10dd6b06b1014802dd1f9ace0c1e4442d0d3b6"
  },
  "datasets/uncertainty.json": {
    "bytes": 6293,
    "sha256": "3ac7ef13aed5954127e7208e4fdde95f72ec7730101f0396053a8ca2c44da681"
  },
  "documentation/CASE-STUDY-CANBERRA-1.5.3.md": {
    "bytes": 2532,
    "sha256": "a93487e5366267d051f05a90675abfad5644a159059da1b387bad3c3c62ca633"
  },
  "documentation/CHANGELOG-1.5.1.md": {
    "bytes": 1384,
    "sha256": "22b9b59fc97329301aea98a9b81eb5b140d4c4973e5b1e604ebbd353f4790398"
  },
  "documentation/CHANGELOG-1.5.2.md": {
    "bytes": 663,
    "sha256": "97006de923db8ff5f8a17e9058dbf2413035d0a4af42b982270ca249f904ecad"
  },
  "documentation/CHANGELOG-1.5.3.md": {
    "bytes": 905,
    "sha256": "b10dae8c1b27db223cb8df650cabd383cee2b5c8f7cc9342c85102ed83842481"
  },
  "documentation/DATA-HUB-1.7.0.md": {
    "bytes": 3987,
    "sha256": "e1f751c6505a79e4fbc3ec423e8c9ed8597cb8208c3aa66dc3b94d464f137ea7"
  },
  "documentation/DEPLOYMENT-1.5.1-FA.md": {
    "bytes": 5814,
    "sha256": "057722e51966bbef762dde868a21d11eb908bed17b63ad28f21c4c08557d3a87"
  },
  "documentation/GIS-1.8.0.md": {
    "bytes": 3911,
    "sha256": "52cfec02a830ba34f71bec37222bdd809b5d359a75b8ba988b25a646bd113664"
  },
  "documentation/LIMITATIONS.md": {
    "bytes": 4818,
    "sha256": "c3bc9ff37e8d6fe395124537108ced65f9b8cf5ff840d7829e03721d9881389c"
  },
  "documentation/QUICK-START-1.5.3-FA.md": {
    "bytes": 2432,
    "sha256": "1a1e5ba98c3c34200d537fdbc48055c8ed76bcbf99a8d1778a36bf1937f5b1a4"
  },
  "documentation/RESCO_Mathematical_Model.md": {
    "bytes": 16555,
    "sha256": "9b4ee6e1a9a2817c2615aec4635ea5d3dc9f695e406841af34a28dadbd9af575"
  },
  "documentation/RESCO_User_Manual.md": {
    "bytes": 10264,
    "sha256": "b51b96e38914ace5f129459f2e8e87065e91da6b1a7955bac85c6de651070694"
  },
  "documentation/RESCO_User_Manual_FA.md": {
    "bytes": 11050,
    "sha256": "9de89134427dff6d5ab4e01d4a328cfb62451fd0a4e842f7656b90acc265b829"
  },
  "documentation/RESCO_Validation_Report.md": {
    "bytes": 7208,
    "sha256": "13a361349cdcb12ceef131ffbd605708b33698d136cb8ce4bd2e9868720d651a"
  },
  "documentation/RESEARCH-1.6.0.md": {
    "bytes": 5122,
    "sha256": "632b40f90202d0a526eb2c8425b615eb193ec810fea606bed1be22171577b2dc"
  },
  "documentation/RESEARCH-2.0.0.md": {
    "bytes": 2896,
    "sha256": "fe7b342374060854f4fd1ee5f364e972fe3def0a8b3d76dc3541083dfc561f1c"
  },
  "documentation/RISK-LAB-1.9.0.md": {
    "bytes": 5384,
    "sha256": "dab3b9b81b552b7508d73538d48447bbdc98485f06abab3a8336d86bf255f8f7"
  },
  "documentation/WORKER-2.0.1-FA.md": {
    "bytes": 5014,
    "sha256": "df78493286805ceeca01c7f6a9ee41a2d095061e6b6c63bc2161af3a18a368c2"
  },
  "documentation/WORKER-2.0.2-FA.md": {
    "bytes": 3035,
    "sha256": "4a707f49d402898ecd20f2bc9042ef31838c531e79f0093d16835dc8e2754be1"
  },
  "index.html": {
    "bytes": 2370,
    "sha256": "eb873df381dee915a48a5e9a72374eb3331371dd70d8742f182897901e29e8f8"
  },
  "src/advanced-examples.mjs": {
    "bytes": 2044,
    "sha256": "5d81bbbb40f1a595c5d6962b476ae8818008a25965c31a4ec5a7804264b3cf8e"
  },
  "src/app.mjs": {
    "bytes": 87053,
    "sha256": "281757f6b08fd26c725de500f7163fe3196a91e96f2ac4446dccb6ca610b63f3"
  },
  "src/configuration.mjs": {
    "bytes": 1787,
    "sha256": "ffac4ea5ab0e33ef885724f951363ed50280670e846e14f65625f33f94d870e1"
  },
  "src/data-hub-view.mjs": {
    "bytes": 9686,
    "sha256": "529605d3952c5465b2eb2277267da724035dfaa1a423031e910421048bbf5643"
  },
  "src/data-hub.mjs": {
    "bytes": 8755,
    "sha256": "1225c9dc4268f5d1f5fe577dbdbf6486cd3dbb61d1f3afe493edde0c308094a3"
  },
  "src/economics.mjs": {
    "bytes": 5185,
    "sha256": "b29008d558a97cc5604fce6ac7566299bb9c59053d969ab2066c36e01ca897bc"
  },
  "src/energy-examples.mjs": {
    "bytes": 4412,
    "sha256": "3de4493d61f8e525151b93b50af3e31442c0e40abe20d6222cf79c5962f34965"
  },
  "src/energy-model.mjs": {
    "bytes": 18778,
    "sha256": "a2530cb0eefdfb9366d9b88eec67fc8e601f1a55407483843b865d6b20d795f3"
  },
  "src/energy-summary.mjs": {
    "bytes": 2710,
    "sha256": "7f82797e5c2b65bc690f39cf401d4d1a1cb3906c9eb3034e03d9a81fc2112e33"
  },
  "src/engine-download.mjs": {
    "bytes": 9081,
    "sha256": "41abcd892073c89a9e28472b733d4b8c820ec7e0f601454ae88937e922d2b467"
  },
  "src/examples.mjs": {
    "bytes": 11703,
    "sha256": "944614930c128a5f72c52620a6b1b9408285a4f66b316862d528d939c9d6da24"
  },
  "src/exchange.mjs": {
    "bytes": 16508,
    "sha256": "41a05f3bd1c188cc93b27e6ff7f190404bd640c42b7f826dd269faed42908e2d"
  },
  "src/fa.mjs": {
    "bytes": 28494,
    "sha256": "41df1018bae3e6c46aa5c119a6332ce3572016ad1830ad57f0a2f13e166e9576"
  },
  "src/geography.mjs": {
    "bytes": 4352,
    "sha256": "e4715f856248c6ff705a8a4f9d1854c5f947e4e10c9ff28ca90d18f862ddf917"
  },
  "src/gis-model.mjs": {
    "bytes": 3828,
    "sha256": "cf5eb853a222846cb0cfc810e0cc415247bcfa9f5d8f659e8de5cc745b997fde"
  },
  "src/gis-view.mjs": {
    "bytes": 14617,
    "sha256": "c90b734f531a1d21b3ea46f1fd7c7dc681c4ae976b19aa899a45afa378955a35"
  },
  "src/i18n.mjs": {
    "bytes": 1736,
    "sha256": "29bead8df55ff59056185cc58a7561ac5ab659846b0bb42e1f7e71280358e662"
  },
  "src/impact-screening.mjs": {
    "bytes": 3613,
    "sha256": "9ca2fb27a632fa3c3a9bcc4659ec00777c40c9f10ade4e02746cf1cf5501aa88"
  },
  "src/job-window.mjs": {
    "bytes": 390,
    "sha256": "5b3f06e45257560db45031d92972bc404e4fcaa7611cf2706d1e5b86537fc0eb"
  },
  "src/network-model.mjs": {
    "bytes": 31314,
    "sha256": "881d692de4c44d7c766f2f9bf8a02a4b4469a924cd98058d890588c33c076e8f"
  },
  "src/network-view.mjs": {
    "bytes": 8164,
    "sha256": "31982843fd34186f827b5fff3d21c14c5403ea9e7e52b115094b138e88690c1a"
  },
  "src/optimizer.mjs": {
    "bytes": 24739,
    "sha256": "f246b89bf3f3d87840669cee4191c01754145379359e6fbdf99154fba41cf719"
  },
  "src/project.mjs": {
    "bytes": 25153,
    "sha256": "08f5cece38b5bc7284d99b068c9da033a637ee8dbe80403db77585b2616e6cb3"
  },
  "src/research-view.mjs": {
    "bytes": 15743,
    "sha256": "03b6dee6cdc0e06c9f230d1370d5b99332ba87b7d1f20a30106dabfaea0ab3f6"
  },
  "src/risk-lab.mjs": {
    "bytes": 9576,
    "sha256": "da23ac68e23d4b885f45ebdc92d9307b40ac33ef5a089c9b4d1eec8e29402cf9"
  },
  "src/risk-view.mjs": {
    "bytes": 12574,
    "sha256": "8185be490ecba6487a66e4abd02f2a919b1438a4017daef8e100c453ca02f982"
  },
  "src/storage.mjs": {
    "bytes": 2573,
    "sha256": "98f8974f0d1c00c1f77eb4b17be2ded3a0058b7897d2c4cc1d15cc033de2d527"
  },
  "src/study-report.mjs": {
    "bytes": 5087,
    "sha256": "c2f824d0b6d3d581be285f5a124219ab1a8d905dc41509cfc32ed8fc48a66152"
  },
  "src/ui.mjs": {
    "bytes": 7301,
    "sha256": "0fd1e4c46b0a104cb744ee24ec52b9b6e238f5f172067c8aebdfc67fc0d3ce7f"
  },
  "src/uncertainty.mjs": {
    "bytes": 3368,
    "sha256": "7a6d5342207fb769b83baaec1550ca5e877e1dbb12086af61523f8166c290624"
  },
  "src/vendor/chunks/000.bin": {
    "bytes": 32768,
    "sha256": "a2d1361a09645917375fa0e4057637ae3d2a4cbd1c2643f125cd558b4c3b41f4"
  },
  "src/vendor/chunks/001.bin": {
    "bytes": 32768,
    "sha256": "5ef40054258018c1e8bd3db007c5a23f4e32bebfa27de805de1a59e2095f85e3"
  },
  "src/vendor/chunks/002.bin": {
    "bytes": 32768,
    "sha256": "6c61c12f6bd996e3a34440f79197d7f2c149a46904bbd1e587ce477eff2aa5d4"
  },
  "src/vendor/chunks/003.bin": {
    "bytes": 32768,
    "sha256": "779fd6cacc0abc134b06c36648f5b41b0b9999c4cf1b216c0fe38f60e7e91687"
  },
  "src/vendor/chunks/004.bin": {
    "bytes": 32768,
    "sha256": "7464b6374650f4a40e9dad32c155065844cc943a6fbd65d3efe485b25584af7e"
  },
  "src/vendor/chunks/005.bin": {
    "bytes": 32768,
    "sha256": "9b945b07d4675cc5e7c5c1a0a4f2b80a8bcad47aed640880852abe29e8e632f0"
  },
  "src/vendor/chunks/006.bin": {
    "bytes": 32768,
    "sha256": "dfe3f13b64467dbd296ddca389ffce06887b5a150ca97c637515e8f3a6349f8b"
  },
  "src/vendor/chunks/007.bin": {
    "bytes": 32768,
    "sha256": "1306d443f16aa5305f96dc035219994958c4fea0c5b57c9320b56bb3462385b7"
  },
  "src/vendor/chunks/008.bin": {
    "bytes": 32768,
    "sha256": "dc6b7e29a745866ae74fec6994ebf6fee3f8abfe3bc24fc92cfde16f3b8425cf"
  },
  "src/vendor/chunks/009.bin": {
    "bytes": 32768,
    "sha256": "b28a87386be2cc297b0aec80b544b2a9a0622e50a51484d0c3fee0dd5707e942"
  },
  "src/vendor/chunks/010.bin": {
    "bytes": 32768,
    "sha256": "e7b905f4f23aa77a2c5122d93074bde4da9c3de0eabc31a96bbf3c05cf609d4e"
  },
  "src/vendor/chunks/011.bin": {
    "bytes": 32768,
    "sha256": "fbedd026ff271bd38b06bb0a47899cbd2f3131f27667bc35a92575be9848511c"
  },
  "src/vendor/chunks/012.bin": {
    "bytes": 32768,
    "sha256": "748ffa3be92e3eef824f1b9f572c3fe0376a0378568fbd5110965325f90820c8"
  },
  "src/vendor/chunks/013.bin": {
    "bytes": 32768,
    "sha256": "59c4ea036ff76cefb823f9ac7bcdee383cfc4d39ad40db2c1af5075878704db6"
  },
  "src/vendor/chunks/014.bin": {
    "bytes": 32768,
    "sha256": "f73e2282a5d58e9f1ba4bba1d8d438d332ee6032f406011425345319d91224cd"
  },
  "src/vendor/chunks/015.bin": {
    "bytes": 32768,
    "sha256": "90575959f2fa5465f73f7ad1e228c7c2da7eb6f321e771619fa8f659403a7bbe"
  },
  "src/vendor/chunks/016.bin": {
    "bytes": 32768,
    "sha256": "08428cdf50a32985423c7868192cae800cfd119a94db9f52eb55e68c8cd4b3bf"
  },
  "src/vendor/chunks/017.bin": {
    "bytes": 32768,
    "sha256": "bff84633a814455efb3d889aa9441950b521fd6472fd91db4c5c3047c6471cfe"
  },
  "src/vendor/chunks/018.bin": {
    "bytes": 32768,
    "sha256": "957b4b7966c7a140b3210757e743ab12ae060df378f951a504668e77825d2b8a"
  },
  "src/vendor/chunks/019.bin": {
    "bytes": 32768,
    "sha256": "6e0492345a7f66587fd18ee7ff6ac1e70770ec0d90d9e9a10669e23edc2b6484"
  },
  "src/vendor/chunks/020.bin": {
    "bytes": 32768,
    "sha256": "f9178955accdfdd7312e66c4ebf7dbfe1dc46d43785a7e6962d5d170561452fe"
  },
  "src/vendor/chunks/021.bin": {
    "bytes": 32768,
    "sha256": "016e9ea870d650b98853e1a7b28bad03bc31391d8571aab4afcd5939f7b7211b"
  },
  "src/vendor/chunks/022.bin": {
    "bytes": 32768,
    "sha256": "cc38dd728be1d4a89014d07baa9ab52ac17f90ba32c23ad0165b11613b39251b"
  },
  "src/vendor/chunks/023.bin": {
    "bytes": 32768,
    "sha256": "dda3adea228e82c1a6256e7c20916ca9716a155429d7782a7a3f4cf342d41441"
  },
  "src/vendor/chunks/024.bin": {
    "bytes": 32768,
    "sha256": "5eeb6b8f1d464a8c18bb62d7d4cdb579855d6cea775861dd9a78f22d645ad044"
  },
  "src/vendor/chunks/025.bin": {
    "bytes": 32768,
    "sha256": "4badbb62a511bbf20d50e79572daaeead6c8f5acaf9ac0710e53bba88d5eeb2c"
  },
  "src/vendor/chunks/026.bin": {
    "bytes": 32768,
    "sha256": "8a1d500b8004dcca414a8af9307f5aa8883bbad2dcf27e661f4bcdaa3d0e5e15"
  },
  "src/vendor/chunks/027.bin": {
    "bytes": 32768,
    "sha256": "8ab9feb55b9c5e273ae349e2f2755be7b937c4d4ad4d07e78804ad18ede19fdd"
  },
  "src/vendor/chunks/028.bin": {
    "bytes": 32768,
    "sha256": "138e3b0b00dcabfaa699f23c6b08e0c3b844c2cb516df4307ee535069a9ed9e0"
  },
  "src/vendor/chunks/029.bin": {
    "bytes": 32768,
    "sha256": "7c6fffa6d06165fe71906a9d853677e83a3997d6a31b771cbafed5240e0697fa"
  },
  "src/vendor/chunks/030.bin": {
    "bytes": 32768,
    "sha256": "c89ffb2789b70e19f58560158eef4aabab37582850ee92cb61f9edd029564673"
  },
  "src/vendor/chunks/031.bin": {
    "bytes": 32768,
    "sha256": "0d9b2fae3701722df5346a0c562f87724d4a543f002fd42fc5805ff1ecefa96b"
  },
  "src/vendor/chunks/032.bin": {
    "bytes": 32768,
    "sha256": "57fb66cd1be96bfff0fe442531c20ec85643cd913edcb834e8b67a32454d2878"
  },
  "src/vendor/chunks/033.bin": {
    "bytes": 32768,
    "sha256": "c6923f5d3717601a5e52c66cd3f07d7c3540e4e31b30b636f43d36f952a972fe"
  },
  "src/vendor/chunks/034.bin": {
    "bytes": 32768,
    "sha256": "068a3112e114affb35fc83b149185e666da22f99d7eeb537f5ff999462700319"
  },
  "src/vendor/chunks/035.bin": {
    "bytes": 32768,
    "sha256": "a6f8ccd4951d12a92f51ae8ac76e5c5b8cbd39c0ea1555993f702aa349603c33"
  },
  "src/vendor/chunks/036.bin": {
    "bytes": 32768,
    "sha256": "ec87f1b4b06ed8d02c62111d1f70789b86ded010f1036dc656a0cd737918eb35"
  },
  "src/vendor/chunks/037.bin": {
    "bytes": 32768,
    "sha256": "b7b8bccb639422be5bedd6e72c4862529ad0e883d41e03f63900d8c3ccd091fe"
  },
  "src/vendor/chunks/038.bin": {
    "bytes": 32768,
    "sha256": "948d0c0094f0970a55ff6abe3b466e962062fe892c45b992cd8a3eb0f1a8b890"
  },
  "src/vendor/chunks/039.bin": {
    "bytes": 32768,
    "sha256": "bde171ca4a1bb5b10ebfa2d2683468cbb9353eb9a9b3986982507b0194408919"
  },
  "src/vendor/chunks/040.bin": {
    "bytes": 32768,
    "sha256": "20d2b551e1c5447e15bda84323023d0ce7fb5bb2292ec2bddbfd3870158e381e"
  },
  "src/vendor/chunks/041.bin": {
    "bytes": 10812,
    "sha256": "039833406dbf6762d12c9dfc6ea73743e4064d22374e7d5c72624b25cb1c4ee9"
  },
  "src/vendor/engine-manifest.json": {
    "bytes": 6397,
    "sha256": "1ec2f571432b736f24f55c3f7a5b2c717c0f97cd1e5803c24c6c1d9120d019b0"
  },
  "src/vendor/engine-manifest.mjs": {
    "bytes": 6420,
    "sha256": "6e2eaf40f33faee108d5e1f83fe84d05c4d0729a1712f46f4c54ecb070e3de9a"
  },
  "src/vendor/highs.mjs": {
    "bytes": 168194,
    "sha256": "2ff9053ac85e9474a4ad9b373c5ed85b71e3c49c549b61d4551301debb6bbaf5"
  },
  "src/vendor/licenses/HiGHS-THIRD-PARTY.md": {
    "bytes": 2522,
    "sha256": "a93082ab82d5f0a01c86b48a142ccea2ed2175f7dccb9e95a04770f4e2ae39a2"
  },
  "src/weather-canberra.mjs": {
    "bytes": 1334,
    "sha256": "2a1d53492cb80ba9a83def5020624b6156064293bb7ca38365f19f54efb9b155"
  },
  "src/weather-data.mjs": {
    "bytes": 5582,
    "sha256": "f0479773013848b382fec2685d1e31e84311b53cfaf10ee8c58be657543a4404"
  },
  "src/worker.mjs": {
    "bytes": 3690,
    "sha256": "1c24b4f34c8ed9ff180c324cbad84e9f9a20f4d2397ae3b2c475cebb4dc58937"
  },
  "src/world-land.mjs": {
    "bytes": 59156,
    "sha256": "d73720feaf1019db7bba615129275720839cf23c8aa745cc35284b37de43c177"
  },
  "templates/RESCO_Excel_Input_Template.xlsx": {
    "bytes": 24991,
    "sha256": "7e1b1307024e89765afa2958c1eb8775e6891669d9ab4b9b6619e6126ede6d58"
  }
};
const SCOPE=self.registration.scope;
const CACHE='resco-offline-'+RELEASE+':'+SCOPE;
const urls=new Map(Object.entries(FILES).map(([path,info])=>[new URL(path,SCOPE).href,{path,...info}]));
const entry=new URL('index.html',SCOPE).href;
const hash=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');
// The only allowed alternative is the exact precomputed LF form of a CSV.
// Do not accept arbitrary newline transformations or unverified content.
async function valid(response,info){
  if(!response||!response.ok||response.type!=='basic')return false;
  const bytes=await response.clone().arrayBuffer();
  const candidates=[info,...(info.lf?[info.lf]:[])].filter(x=>x.bytes===bytes.byteLength);
  if(!candidates.length)return false;
  const digest=await hash(bytes);return candidates.some(x=>x.sha256===digest);
}
async function download(url,info){
  const ctl=new AbortController();const timer=setTimeout(()=>ctl.abort(),90000);
  try{const response=await fetch(url,{cache:'reload',credentials:'same-origin',signal:ctl.signal,redirect:'error'});if(!response.ok)throw Error('HTTP '+response.status);if(!await valid(response,info))throw Error('SHA-256 / size mismatch (received '+(await response.clone().arrayBuffer()).byteLength+' bytes; expected '+info.bytes+(info.lf?' or '+info.lf.bytes:'')+')');return response;}
  catch(e){throw Error(info.path+': '+(e.name==='AbortError'?'download timed out':e.message));}finally{clearTimeout(timer);}
}
self.addEventListener('install',event=>event.waitUntil(Promise.resolve()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('fetch',event=>{
  const req=event.request;if(req.method!=='GET'||req.headers.has('Range'))return;
  const u=new URL(req.url);let key=req.url;
  if(req.mode==='navigate'&&(u.pathname===new URL(SCOPE).pathname||u.pathname===new URL(entry).pathname)&&u.origin===new URL(SCOPE).origin)key=entry;
  const info=urls.get(key);if(!info)return;
  event.respondWith((async()=>{const cache=await caches.open(CACHE);const saved=await cache.match(key);if(await valid(saved,info))return saved;return download(key,info);})());
});
let preparation=null;
async function scan(cache,notify){let done=0;for(const [url,info] of urls){if(await valid(await cache.match(url),info))done++;if(notify)notify(done,urls.size,info.path);}return done;}
async function prepare(notify){
  const cache=await caches.open(CACHE);let done=0;const entries=[...urls];let next=0;let failure=null;
  async function run(){while(!failure){const i=next++;if(i>=entries.length)return;const [url,info]=entries[i];try{if(!await valid(await cache.match(url),info)){const response=await download(url,info);await cache.put(url,response);}done++;notify(done,urls.size,info.path);}catch(e){failure??=e;}}}
  await Promise.all(Array.from({length:4},()=>run()));if(failure)throw failure;
  notify(0,urls.size,'Verifying cached files');const verified=await scan(cache,notify);if(verified!==urls.size)throw Error('Cache readback incomplete');return verified;
}
self.addEventListener('message',event=>{
  const port=event.ports[0],data=event.data;if(!port)return;
  const send=(message)=>port.postMessage({release:RELEASE,...message});
  if(data?.release!==RELEASE||!['prepare','status'].includes(data.action)){send({kind:'error',detail:'Wrong release or request'});return;}
  event.waitUntil((async()=>{try{
    let done;
    if(data.action==='prepare'){
      if(preparation)throw Error('Preparation already running in another tab. Retry after it finishes.');
      preparation=prepare((done,total,detail)=>send({kind:'progress',done,total,detail}));
      try{done=await preparation;}finally{preparation=null;}
    }else{done=await scan(await caches.open(CACHE));}
    send({kind:'result',done,total:urls.size,ready:done===urls.size});
  }catch(e){send({kind:'error',detail:String(e.message||e)});}})());
});
