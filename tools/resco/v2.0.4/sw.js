const RELEASE="2.0.4";
const FILES={
  "assets/mark.svg": {
    "bytes": 416,
    "sha256": "80b4b8b1407f7565282f00b35ff5fb92de07c25b6c89db9b2e7ec5e9a4e3c560",
    "alternates": [
      {
        "bytes": 421,
        "sha256": "5bc4b582510561de2ee67af55a8df7cf85af4de8d396288b2a4a876c7137290c"
      }
    ]
  },
  "assets/studio-2.0.2.css": {
    "bytes": 22854,
    "sha256": "b2b32d51cf8be724f2ab8fedba3e663b5be1eaca1025941e2b51fff83c00aef5",
    "alternates": [
      {
        "bytes": 23135,
        "sha256": "d4431c49d7a08bbca567c78795f3c980cd73f1c3d8aad1b40241ff3a7cec8de3"
      }
    ]
  },
  "datasets/README.md": {
    "bytes": 2130,
    "sha256": "0e93e590491d6b2690b4e8b83e1c21bf2d794eaeb34f0e20947c955b6fe7fd27",
    "alternates": [
      {
        "bytes": 2150,
        "sha256": "a10ec1d95c8e2daa195352a0c30b9be1876855e738f05102356470c9f22e52f8"
      }
    ]
  },
  "datasets/benchmark-csv/CashFlows.csv": {
    "bytes": 127,
    "sha256": "ced6769c840a3de88d93331e4480bcef61add2424cc249d1966a4f398ccc29db",
    "alternates": [
      {
        "bytes": 126,
        "sha256": "3c972995828f3f1ea9a33093f1e645f82640fdebafbf48f102592c9bb538e1e9"
      }
    ]
  },
  "datasets/benchmark-csv/Demand.csv": {
    "bytes": 111,
    "sha256": "4f8762da66e38b5a49007432c6679566b97304700ed3c494e848b25fd7f0c1c8",
    "alternates": [
      {
        "bytes": 109,
        "sha256": "39c77bfec438cc642bfa169e109434eeb9b1b30ce59019e80f75ce83c3e9f195"
      }
    ]
  },
  "datasets/benchmark-csv/Disposal.csv": {
    "bytes": 88,
    "sha256": "ef202ccc3c8b7a931a12cd3e607a6146fef8b81527a2cb9378cb91fdb97b8c9c",
    "alternates": [
      {
        "bytes": 87,
        "sha256": "4c4bc015b30ee4ced6afc1b9134c74e635c70f81691701c983de5357918b719b"
      }
    ]
  },
  "datasets/benchmark-csv/Facilities.csv": {
    "bytes": 109,
    "sha256": "a91425984f9224216a28700fc2fca2de1b4f5d06171270b91d8a4b795bbd9306",
    "alternates": [
      {
        "bytes": 106,
        "sha256": "7671917fece158da6bdec3b72443766fe0260a0935b6afec4bd9417adb05c8fd"
      }
    ]
  },
  "datasets/benchmark-csv/Histories.csv": {
    "bytes": 36,
    "sha256": "33438a015e3030eeb1f03266afc6cfb724cebb9a5596885cd26cc5be506ff39b",
    "alternates": [
      {
        "bytes": 35,
        "sha256": "410c986a377e79d84c635364ac78178e407deb05236f38eced25192901e1b7ec"
      }
    ]
  },
  "datasets/benchmark-csv/Nodes.csv": {
    "bytes": 235,
    "sha256": "31c0075d3e12bd3e8bc0e239122ba238330ae028a715cb88b502c6101b755b7e",
    "alternates": [
      {
        "bytes": 230,
        "sha256": "7e0903342a4551d213fabe9911ccaf1e594b5928ae69a48b47f23ec9b96e381d"
      }
    ]
  },
  "datasets/benchmark-csv/Overrides.csv": {
    "bytes": 59,
    "sha256": "e95299db0270e957eb8c5a6c32aadf39626ffe6e62b476e61947f3f69f4fac8c",
    "alternates": [
      {
        "bytes": 58,
        "sha256": "fdcbfa1bb2a239eaa5e4a0bc633768211218d5f5acaf5ebd1515a406cc1d7571"
      }
    ]
  },
  "datasets/benchmark-csv/Periods.csv": {
    "bytes": 74,
    "sha256": "f2fb4b0d8fd21232fe61d969d3484d6caf1b83adc0670fc19f88afb259ea47e0",
    "alternates": [
      {
        "bytes": 72,
        "sha256": "02b5e890cf05f58a47b1389dce6ef31baf511ee07bf5679ff7825ea5b04e971f"
      }
    ]
  },
  "datasets/benchmark-csv/Products.csv": {
    "bytes": 87,
    "sha256": "cd533fd4e8f4858cefcd0864369d64270f9e104cd1ead605637988b46d506b08",
    "alternates": [
      {
        "bytes": 84,
        "sha256": "fc3d939c5f42fd11e83d3fc560d86522a2ff078189dffe71138092f664d544de"
      }
    ]
  },
  "datasets/benchmark-csv/Project.csv": {
    "bytes": 724,
    "sha256": "05271d882d180069f91ba7c9370b170b7227ea69ef4622222b11bb69a027a41b",
    "alternates": [
      {
        "bytes": 703,
        "sha256": "fa2efcc2c3b23e11decc61f4caada24845e4f16d53517a154b82a504afbc337b"
      }
    ]
  },
  "datasets/benchmark-csv/Recipes.csv": {
    "bytes": 203,
    "sha256": "32fe04cc298784bf7d79508a3c0a749a910ab0f95d35f3468cf47c46e2d144f9",
    "alternates": [
      {
        "bytes": 198,
        "sha256": "80fbea63085f14f0bbc4028cbc89487cc78ea002cf45d214628590195d9d6c29"
      }
    ]
  },
  "datasets/benchmark-csv/Routes.csv": {
    "bytes": 618,
    "sha256": "2d19e9e397f5f098bf9dae01e5533f624d68fe80538b7e747cfca0940bbe9017",
    "alternates": [
      {
        "bytes": 613,
        "sha256": "9290e41baf104fbb13663c14f5d3c8317ed25d2633b3bbfdf9637661b9096c38"
      }
    ]
  },
  "datasets/benchmark-csv/Scenarios.csv": {
    "bytes": 27,
    "sha256": "7ac28c48688dd64e4e499aa6d81b2e84b65a73fd54098652446afb143ffd8fc7",
    "alternates": [
      {
        "bytes": 26,
        "sha256": "2f1a58aef1b60b35dbe5ffa3402eb6a8598afc75637e55b8a9aa17013ea97921"
      }
    ]
  },
  "datasets/benchmark-csv/Sources.csv": {
    "bytes": 105,
    "sha256": "b4f7de35b98b0f79c2910d7368eaf6f2592eb7e6a53f28ef7cfb5111c88e4d46",
    "alternates": [
      {
        "bytes": 104,
        "sha256": "1802d95a39b7056043bc6e912f03dbd0a04a1b50d9bcfdf096095d54702ea083"
      }
    ]
  },
  "datasets/benchmark-csv/Storage.csv": {
    "bytes": 110,
    "sha256": "ea1cfd8f02485abb6ced380fd81103a90ab767c496fb7143a4c56f79add9c827",
    "alternates": [
      {
        "bytes": 109,
        "sha256": "98cdcd1cace73570e2e575af3d7770b6fc510f1f802b733bebfc75d90cc6b746"
      }
    ]
  },
  "datasets/benchmark-csv/Supply.csv": {
    "bytes": 156,
    "sha256": "dcd5f6f660363ed85f491c4760a029b93d1cc6eb5dd160fd6de595a3d468849e",
    "alternates": [
      {
        "bytes": 154,
        "sha256": "5b6f5fc8ff7b5301f6aa482146ae642a711ea48ca3f0a5e4c15dde76e4bf58da"
      }
    ]
  },
  "datasets/benchmark-csv/Technologies.csv": {
    "bytes": 350,
    "sha256": "6fdd99ca62eb34d36813781467b9567792b8d3758d5b786a4b86ff603becf926",
    "alternates": [
      {
        "bytes": 347,
        "sha256": "e7f2dfbd8f56260053da1d185bdf14b021c8d441e8a272ac46d682d258b05cfa"
      }
    ]
  },
  "datasets/benchmark.json": {
    "bytes": 5915,
    "sha256": "a87f8dfde1deca729902118078e3558a08763999b2cf76933de58bb3c4f03ee5",
    "alternates": [
      {
        "bytes": 6208,
        "sha256": "62699ab903846519fbf603d48d7b3c67786866421bd5bd412e4d01bb51c05d15"
      }
    ]
  },
  "datasets/biomass.json": {
    "bytes": 9579,
    "sha256": "7278ec576493115b6add7dcd74404691edbdec2c396eb1b788633237cd77c12a",
    "alternates": [
      {
        "bytes": 10043,
        "sha256": "90ce0f6beae1663017b145c42934b46533c7b26a0b4f79d482693b62fca625bc"
      }
    ]
  },
  "datasets/budgeted.json": {
    "bytes": 5910,
    "sha256": "1675e1be8358fc7d36d15da64c11866eae2bcfbc7ae27a05ad6bd3e339f0a1d0",
    "alternates": [
      {
        "bytes": 6203,
        "sha256": "bf286d7ea9f31f79c3b64156600759c2529b937451e09b30f557c03a5701490b"
      }
    ]
  },
  "datasets/disruption.json": {
    "bytes": 6300,
    "sha256": "1ba5e3e675258bd785a8dcbd5b113291976c60c207f88e864f8608a796a11909",
    "alternates": [
      {
        "bytes": 6614,
        "sha256": "53bdb825bbec81307b2ec403218eb03ccc0d2aad3bc4450e8756b7a9ba476967"
      }
    ]
  },
  "datasets/energy/README.md": {
    "bytes": 2769,
    "sha256": "759a0c71f5f559dda02d273bb5684df65b363e49fee779f00c978efd46010c52",
    "alternates": [
      {
        "bytes": 2789,
        "sha256": "f41081c8bbc33d52bd99b9c87335b1edfe4b043e02f089edff7e47dcd97ef3a4"
      }
    ]
  },
  "datasets/energy/ammonia.json": {
    "bytes": 1332,
    "sha256": "c842030ad640af89e953748886b5d87e2b9ef3d8bb2a470c2d66f0c882ff8433",
    "alternates": [
      {
        "bytes": 1410,
        "sha256": "94c3187c5f792ad63ba8568d4e762692428b04e5ab02230e65080f06171ab9b9"
      }
    ]
  },
  "datasets/energy/canberra-power.csv": {
    "bytes": 1105,
    "sha256": "616787bc350522728ec4664e868c203de603d42f43dda824be7c271570b6b029",
    "alternates": [
      {
        "bytes": 1056,
        "sha256": "d99f1649b6f8959fd0cbb876a90a3aec763ed291b2463de1199770115f31de66"
      }
    ]
  },
  "datasets/energy/canberra.json": {
    "bytes": 6555,
    "sha256": "29061364bc0386b1597c02d00982526e04faafecf6c78919268d614746262b14",
    "alternates": [
      {
        "bytes": 6949,
        "sha256": "c4a78aac9428225789c59a974d738956ef64af03b4edfcf571e6268b4ec690a7"
      }
    ]
  },
  "datasets/energy/environmental-screening.json": {
    "bytes": 789,
    "sha256": "442436a04b61ce5f45447a957fbd3f56e4663d27c129f9a7470bfd6f42357427",
    "alternates": [
      {
        "bytes": 820,
        "sha256": "f73effcbc49c9c3465dcd9a2cf60bc6d59c6d8a0b483069d97c1929a9e442a7c"
      }
    ]
  },
  "datasets/energy/hydrogen.json": {
    "bytes": 1261,
    "sha256": "48cb15c0bc5f7d027e950f0c0da9dbbae59fcc13fdf12b6b191a6f6f08121ede",
    "alternates": [
      {
        "bytes": 1337,
        "sha256": "84206adf491313909a2fc88120121374a84fbc5d68373d42dec291609829f713"
      }
    ]
  },
  "datasets/energy/solar-battery.json": {
    "bytes": 939,
    "sha256": "06e8e3424b650a3688d5e6933f970450c7b118aba16644de6100fd1c8f6bbe4b",
    "alternates": [
      {
        "bytes": 995,
        "sha256": "e8a77bccfce20360cd55d5533c357365c45f07190d9e56c735bd049514ec87ba"
      }
    ]
  },
  "datasets/energy/wind-line.json": {
    "bytes": 861,
    "sha256": "b6ee6b4a58dfbfc40a54d7128a48f488a005eccc54f3d8047303769a8ed77fe3",
    "alternates": [
      {
        "bytes": 914,
        "sha256": "986f9865cf84ac4ac230d0e6e4ad89b11b6962393895f18ef6e1943e3875e943"
      }
    ]
  },
  "datasets/ethanol.json": {
    "bytes": 5557,
    "sha256": "19fe4c5b8b1665e7e0386e00f5677130f150eb5da2de68a3a264db7fa9b96a51",
    "alternates": [
      {
        "bytes": 5825,
        "sha256": "198e227690fc1b1a6d9052e25bb008948948e3ee9418aa64115aca139acae443"
      }
    ]
  },
  "datasets/investment.json": {
    "bytes": 4624,
    "sha256": "bf6552b1381866075e9749f6afb599943a2aca7a5c18cadd650c29736451f333",
    "alternates": [
      {
        "bytes": 4855,
        "sha256": "eee43b7c512babd23804833dbcb422f0956fc38694ebe7fd40f98169e6670b9a"
      }
    ]
  },
  "datasets/multistage.json": {
    "bytes": 10006,
    "sha256": "7666db03a0388d9c40c3ce0c0d65081e766e2cf6f9afbb09d66b93dec37b7e9a",
    "alternates": [
      {
        "bytes": 10526,
        "sha256": "2bd237dc025e30161de8ce4d37d696d65718e9f7e506e56dd9ef0f65189771f5"
      }
    ]
  },
  "datasets/pareto.json": {
    "bytes": 5899,
    "sha256": "affb40946f2c43436d352f374b99051be6e41bc6b7d79311699ba62e05b43fe9",
    "alternates": [
      {
        "bytes": 6192,
        "sha256": "44b7c84e7818ff311b0cb84be545e78cc8f881b9f96ba670f6f96dd1af915eff"
      }
    ]
  },
  "datasets/saf.json": {
    "bytes": 5449,
    "sha256": "07b7897399d2a96dfffa61681c10dd6b06b1014802dd1f9ace0c1e4442d0d3b6",
    "alternates": [
      {
        "bytes": 5707,
        "sha256": "0e217e5cf725f30d4822af7bbd6ab3d11bd91d34ddb204ec8e7bbb5c251e78db"
      }
    ]
  },
  "datasets/uncertainty.json": {
    "bytes": 6293,
    "sha256": "3ac7ef13aed5954127e7208e4fdde95f72ec7730101f0396053a8ca2c44da681",
    "alternates": [
      {
        "bytes": 6607,
        "sha256": "2cccb0d5adcbe12e079e582dbf53f99de8faab9f064c4c01f860d4be4eea7528"
      }
    ]
  },
  "documentation/CASE-STUDY-CANBERRA-1.5.3.md": {
    "bytes": 2532,
    "sha256": "a93487e5366267d051f05a90675abfad5644a159059da1b387bad3c3c62ca633",
    "alternates": [
      {
        "bytes": 2553,
        "sha256": "9b9dce99b51ea2428b979179050058d93c6222ff0e9541cae874f89e07a58b8e"
      }
    ]
  },
  "documentation/CHANGELOG-1.5.1.md": {
    "bytes": 1384,
    "sha256": "22b9b59fc97329301aea98a9b81eb5b140d4c4973e5b1e604ebbd353f4790398",
    "alternates": [
      {
        "bytes": 1395,
        "sha256": "7fa9c052521014639160673593bf6823a09c59a89f5082d90665771fbceba394"
      }
    ]
  },
  "documentation/CHANGELOG-1.5.2.md": {
    "bytes": 663,
    "sha256": "97006de923db8ff5f8a17e9058dbf2413035d0a4af42b982270ca249f904ecad",
    "alternates": [
      {
        "bytes": 672,
        "sha256": "025533249d0db01123b04af25cba942eecde0fad4ecf72d02fdf38fe4c007e90"
      }
    ]
  },
  "documentation/CHANGELOG-1.5.3.md": {
    "bytes": 905,
    "sha256": "b10dae8c1b27db223cb8df650cabd383cee2b5c8f7cc9342c85102ed83842481",
    "alternates": [
      {
        "bytes": 915,
        "sha256": "060d843fb624ac1e36737d198b0d4963bda679d6c930549d7bcc2aceae9aa4bc"
      }
    ]
  },
  "documentation/DATA-HUB-1.7.0.md": {
    "bytes": 3987,
    "sha256": "e1f751c6505a79e4fbc3ec423e8c9ed8597cb8208c3aa66dc3b94d464f137ea7",
    "alternates": [
      {
        "bytes": 4004,
        "sha256": "5d46c1d83d2d66dd2155e0a7e79b531bc84ae03bfd2c21e6bb0f887c0e011e8d"
      }
    ]
  },
  "documentation/DEPLOYMENT-1.5.1-FA.md": {
    "bytes": 5814,
    "sha256": "057722e51966bbef762dde868a21d11eb908bed17b63ad28f21c4c08557d3a87",
    "alternates": [
      {
        "bytes": 5834,
        "sha256": "3626eef2998e2647f68e09e0cc2112dbc18b51d3c4706829e38bf5a7f7556e54"
      }
    ]
  },
  "documentation/GIS-1.8.0.md": {
    "bytes": 3911,
    "sha256": "52cfec02a830ba34f71bec37222bdd809b5d359a75b8ba988b25a646bd113664",
    "alternates": [
      {
        "bytes": 3924,
        "sha256": "e6c6a06d6a397afb232d79e774c109281c3436346ced95b6db1a7f4821e5e751"
      }
    ]
  },
  "documentation/LIMITATIONS.md": {
    "bytes": 4818,
    "sha256": "c3bc9ff37e8d6fe395124537108ced65f9b8cf5ff840d7829e03721d9881389c",
    "alternates": [
      {
        "bytes": 4851,
        "sha256": "4b2610c019d89b6c849e1dd0989c83e65b9e12338598836aa981f97f6cd3799a"
      }
    ]
  },
  "documentation/QUICK-START-1.5.3-FA.md": {
    "bytes": 2432,
    "sha256": "1a1e5ba98c3c34200d537fdbc48055c8ed76bcbf99a8d1778a36bf1937f5b1a4",
    "alternates": [
      {
        "bytes": 2443,
        "sha256": "d2e76b6cc5ca5af7d44d2e073a794b16d25f1c6219e0dcbbe8f90ac27e479f32"
      }
    ]
  },
  "documentation/RESCO_Mathematical_Model.md": {
    "bytes": 16555,
    "sha256": "9b4ee6e1a9a2817c2615aec4635ea5d3dc9f695e406841af34a28dadbd9af575",
    "alternates": [
      {
        "bytes": 16676,
        "sha256": "3b83832853508d406da321e6820843136a2478535309b26d4516a40812eaa728"
      }
    ]
  },
  "documentation/RESCO_User_Manual.md": {
    "bytes": 10264,
    "sha256": "b51b96e38914ace5f129459f2e8e87065e91da6b1a7955bac85c6de651070694",
    "alternates": [
      {
        "bytes": 10338,
        "sha256": "a17cc3b61d39575b41a5432a1f71d439cc6964a359b5f62bfc6160f38bb4682d"
      }
    ]
  },
  "documentation/RESCO_User_Manual_FA.md": {
    "bytes": 11050,
    "sha256": "9de89134427dff6d5ab4e01d4a328cfb62451fd0a4e842f7656b90acc265b829",
    "alternates": [
      {
        "bytes": 11102,
        "sha256": "80747532abdbe80dadfbd9c4053ca6ed86362464413133a2bd74876611bc4355"
      }
    ]
  },
  "documentation/RESCO_Validation_Report.md": {
    "bytes": 7208,
    "sha256": "13a361349cdcb12ceef131ffbd605708b33698d136cb8ce4bd2e9868720d651a",
    "alternates": [
      {
        "bytes": 7272,
        "sha256": "58bd25b6081b23e2098635b16000a1beb6bde53f8ada92041dadf739ad6785e0"
      }
    ]
  },
  "documentation/RESEARCH-1.6.0.md": {
    "bytes": 5122,
    "sha256": "632b40f90202d0a526eb2c8425b615eb193ec810fea606bed1be22171577b2dc",
    "alternates": [
      {
        "bytes": 5141,
        "sha256": "de59755ab4a3fa82db8072b5c1fecf4be11321deb7b72a83cdf4d753ed38a477"
      }
    ]
  },
  "documentation/RESEARCH-2.0.0.md": {
    "bytes": 2896,
    "sha256": "fe7b342374060854f4fd1ee5f364e972fe3def0a8b3d76dc3541083dfc561f1c",
    "alternates": [
      {
        "bytes": 2910,
        "sha256": "a7e4740d08157d0e16fbf299d9687c4383f676415764f040934ee3a5f4e08846"
      }
    ]
  },
  "documentation/RISK-LAB-1.9.0.md": {
    "bytes": 5384,
    "sha256": "dab3b9b81b552b7508d73538d48447bbdc98485f06abab3a8336d86bf255f8f7",
    "alternates": [
      {
        "bytes": 5411,
        "sha256": "b1d13932b75961b45a83a7aa68de70a7e0180167bbfdf1b58f279a41cb58cb01"
      }
    ]
  },
  "documentation/WORKER-2.0.1-FA.md": {
    "bytes": 5014,
    "sha256": "df78493286805ceeca01c7f6a9ee41a2d095061e6b6c63bc2161af3a18a368c2",
    "alternates": [
      {
        "bytes": 5034,
        "sha256": "c8036c24864874ce96fb37639e4843febf85ad57d9d1c200aa270250bf491933"
      }
    ]
  },
  "documentation/WORKER-2.0.2-FA.md": {
    "bytes": 3035,
    "sha256": "4a707f49d402898ecd20f2bc9042ef31838c531e79f0093d16835dc8e2754be1",
    "alternates": [
      {
        "bytes": 3048,
        "sha256": "57ad93f5ff83797ea99db0ca32bc232f60d7d18d87d05bec48d214ecfca658c3"
      }
    ]
  },
  "index.html": {
    "bytes": 2370,
    "sha256": "eb873df381dee915a48a5e9a72374eb3331371dd70d8742f182897901e29e8f8",
    "alternates": [
      {
        "bytes": 2413,
        "sha256": "266fcb94741ac8f25cdbf942de7f8fde8e99c14496384953f2ca41c577968494"
      }
    ]
  },
  "src/advanced-examples.mjs": {
    "bytes": 2044,
    "sha256": "5d81bbbb40f1a595c5d6962b476ae8818008a25965c31a4ec5a7804264b3cf8e",
    "alternates": [
      {
        "bytes": 2083,
        "sha256": "da62130eb834775ab3c04b21afb3b52cfa657146367fda018b57fdea18542a17"
      }
    ]
  },
  "src/app.mjs": {
    "bytes": 87454,
    "sha256": "5cb00de4037222747017cb995569ac5b480a47ef310f1c8d6fd1e9c412706d6b",
    "alternates": [
      {
        "bytes": 88616,
        "sha256": "fc014ec400ed9e0604b73b052285fb861091c0edc195371eb9276a22300a3454"
      }
    ]
  },
  "src/configuration.mjs": {
    "bytes": 1787,
    "sha256": "ffac4ea5ab0e33ef885724f951363ed50280670e846e14f65625f33f94d870e1",
    "alternates": [
      {
        "bytes": 1831,
        "sha256": "716c4493425c47e4d13af1b8dc0ff5372ece136472efd36ee035e2b14802e76f"
      }
    ]
  },
  "src/data-hub-view.mjs": {
    "bytes": 9686,
    "sha256": "529605d3952c5465b2eb2277267da724035dfaa1a423031e910421048bbf5643",
    "alternates": [
      {
        "bytes": 9720,
        "sha256": "0ebfb7e16ff9a502bddb4b8409dc1284e87cd811b899e484bc7905487e99017f"
      }
    ]
  },
  "src/data-hub.mjs": {
    "bytes": 8755,
    "sha256": "1225c9dc4268f5d1f5fe577dbdbf6486cd3dbb61d1f3afe493edde0c308094a3",
    "alternates": [
      {
        "bytes": 8810,
        "sha256": "9204ac1dd2fd8bd4e37aed8bc9bffac9812ccbdfb337e585974653b68b7281d3"
      }
    ]
  },
  "src/economics.mjs": {
    "bytes": 5185,
    "sha256": "b29008d558a97cc5604fce6ac7566299bb9c59053d969ab2066c36e01ca897bc",
    "alternates": [
      {
        "bytes": 5270,
        "sha256": "d7a0ccc4617f2047fab4d93fb12ff122c773d8dfa001298d2abdf89a4b3c1f26"
      }
    ]
  },
  "src/energy-examples.mjs": {
    "bytes": 4412,
    "sha256": "3de4493d61f8e525151b93b50af3e31442c0e40abe20d6222cf79c5962f34965",
    "alternates": [
      {
        "bytes": 4483,
        "sha256": "dcf4284f83f19a53d79ed8a4223715cb69a2d390328c52e1da1d80b50048d65d"
      }
    ]
  },
  "src/energy-model.mjs": {
    "bytes": 18778,
    "sha256": "a2530cb0eefdfb9366d9b88eec67fc8e601f1a55407483843b865d6b20d795f3",
    "alternates": [
      {
        "bytes": 19071,
        "sha256": "af8ba0faf8ea3fb66e09966c90905c27c9a7d325d698be1445c2eecdd20b577f"
      }
    ]
  },
  "src/energy-summary.mjs": {
    "bytes": 2710,
    "sha256": "7f82797e5c2b65bc690f39cf401d4d1a1cb3906c9eb3034e03d9a81fc2112e33",
    "alternates": [
      {
        "bytes": 2731,
        "sha256": "2684e5142d91e010c52bad747ff334eb56c325a42fe33ad210efe2a25f407395"
      }
    ]
  },
  "src/engine-download.mjs": {
    "bytes": 9081,
    "sha256": "41abcd892073c89a9e28472b733d4b8c820ec7e0f601454ae88937e922d2b467",
    "alternates": [
      {
        "bytes": 9185,
        "sha256": "192c2400e217c854ff8cc6cf4526ccd0c68cdbc7674f10a9af8dea0fb2341d81"
      }
    ]
  },
  "src/examples.mjs": {
    "bytes": 11703,
    "sha256": "944614930c128a5f72c52620a6b1b9408285a4f66b316862d528d939c9d6da24",
    "alternates": [
      {
        "bytes": 11865,
        "sha256": "f00f22c7884220997e7418695377104cd91151ac3d3a96d2ae8c08913ecf8d54"
      }
    ]
  },
  "src/exchange.mjs": {
    "bytes": 16508,
    "sha256": "41a05f3bd1c188cc93b27e6ff7f190404bd640c42b7f826dd269faed42908e2d",
    "alternates": [
      {
        "bytes": 16859,
        "sha256": "a08e0c6b7ed6013bc4bb18015ea9c2f28085a479dbfd11f7f738f72299e10929"
      }
    ]
  },
  "src/fa.mjs": {
    "bytes": 28494,
    "sha256": "41df1018bae3e6c46aa5c119a6332ce3572016ad1830ad57f0a2f13e166e9576",
    "alternates": [
      {
        "bytes": 29035,
        "sha256": "6decf8faa118b077df9ebf16a6a96336066a8e864680081063420e14e4cce066"
      }
    ]
  },
  "src/geography.mjs": {
    "bytes": 4352,
    "sha256": "e4715f856248c6ff705a8a4f9d1854c5f947e4e10c9ff28ca90d18f862ddf917",
    "alternates": [
      {
        "bytes": 4432,
        "sha256": "b379bf28ed828f4540dc3e3ba67e66a885f227b723ead5158137e93a1b6770d0"
      }
    ]
  },
  "src/gis-model.mjs": {
    "bytes": 3828,
    "sha256": "cf5eb853a222846cb0cfc810e0cc415247bcfa9f5d8f659e8de5cc745b997fde",
    "alternates": [
      {
        "bytes": 3878,
        "sha256": "695ff7889aafff8c9b2e21f1f20ec7c800997e820956f7c8b4877e1ed6b1ac61"
      }
    ]
  },
  "src/gis-view.mjs": {
    "bytes": 14617,
    "sha256": "c90b734f531a1d21b3ea46f1fd7c7dc681c4ae976b19aa899a45afa378955a35",
    "alternates": [
      {
        "bytes": 14689,
        "sha256": "6f9aad894c060d328b8faf0a91baf0e8923a0d73a2dfe73852620c3dfc6ab63f"
      }
    ]
  },
  "src/i18n.mjs": {
    "bytes": 1736,
    "sha256": "29bead8df55ff59056185cc58a7561ac5ab659846b0bb42e1f7e71280358e662",
    "alternates": [
      {
        "bytes": 1776,
        "sha256": "e949ecab0a731217614d308ef22fd65fb0d2435a4f4b7cfd99417dbc4e793c37"
      }
    ]
  },
  "src/impact-screening.mjs": {
    "bytes": 3613,
    "sha256": "9ca2fb27a632fa3c3a9bcc4659ec00777c40c9f10ade4e02746cf1cf5501aa88",
    "alternates": [
      {
        "bytes": 3663,
        "sha256": "4c846f5de693945bae76b3045d4d5cd8f89088abfe3df764d700867e93c96504"
      }
    ]
  },
  "src/job-window.mjs": {
    "bytes": 390,
    "sha256": "5b3f06e45257560db45031d92972bc404e4fcaa7611cf2706d1e5b86537fc0eb",
    "alternates": [
      {
        "bytes": 396,
        "sha256": "893bf36bdd08d47bdf3b945bae5bc8dc6d8f565fb397121ea401c80b24bedb9d"
      }
    ]
  },
  "src/network-model.mjs": {
    "bytes": 31314,
    "sha256": "881d692de4c44d7c766f2f9bf8a02a4b4469a924cd98058d890588c33c076e8f",
    "alternates": [
      {
        "bytes": 31945,
        "sha256": "13d98c3c5a669ef5b9077a3f5cd790fc2432b4cbd2900c53bba401e16239f35b"
      }
    ]
  },
  "src/network-view.mjs": {
    "bytes": 8164,
    "sha256": "31982843fd34186f827b5fff3d21c14c5403ea9e7e52b115094b138e88690c1a",
    "alternates": [
      {
        "bytes": 8302,
        "sha256": "9adbc3abca123279e25d23cc7ae9ab556f1d627fa644852790d0aecf9077f69d"
      }
    ]
  },
  "src/offline-prepare.mjs": {
    "bytes": 2808,
    "sha256": "c65198a6d3a7bf8b27310abd5c4adc347997095549963b1fe34006dfdd8a2972",
    "alternates": [
      {
        "bytes": 2843,
        "sha256": "13f7f17ead4322eb8cb5a59bdeb74eac0ba45c9321b9d444d0986dc116f106bc"
      }
    ]
  },
  "src/optimizer.mjs": {
    "bytes": 24739,
    "sha256": "f246b89bf3f3d87840669cee4191c01754145379359e6fbdf99154fba41cf719",
    "alternates": [
      {
        "bytes": 25102,
        "sha256": "33bc3102cac0ed344d150e5545e29e6d17238c94cc2c49fb344dd32eb1eb7550"
      }
    ]
  },
  "src/project.mjs": {
    "bytes": 25153,
    "sha256": "a1ea548ff29cd8b9019f543c9f72443f20c6f905f8b7e50d48c64b1b934509b0",
    "alternates": [
      {
        "bytes": 25575,
        "sha256": "54f9f29c368ea096f7905a727c5bc56d6d1601073d8b84efa98c2eaf33198e01"
      }
    ]
  },
  "src/research-view.mjs": {
    "bytes": 15743,
    "sha256": "03b6dee6cdc0e06c9f230d1370d5b99332ba87b7d1f20a30106dabfaea0ab3f6",
    "alternates": [
      {
        "bytes": 15906,
        "sha256": "f38077b5e7bca662d05eafbeb7384fb568d570b9bee4b2f34d9c3e0edefeae79"
      }
    ]
  },
  "src/risk-lab.mjs": {
    "bytes": 9576,
    "sha256": "da23ac68e23d4b885f45ebdc92d9307b40ac33ef5a089c9b4d1eec8e29402cf9",
    "alternates": [
      {
        "bytes": 9599,
        "sha256": "0db51c5448037bd95d6e77997f92e50fcc45ce060606cf3fe9a0fab9c82fda69"
      }
    ]
  },
  "src/risk-view.mjs": {
    "bytes": 12574,
    "sha256": "8185be490ecba6487a66e4abd02f2a919b1438a4017daef8e100c453ca02f982",
    "alternates": [
      {
        "bytes": 12600,
        "sha256": "6c9bde9350b9d694f7ad0b4389a56eea8d6fb217f456dad13222b521b727416f"
      }
    ]
  },
  "src/storage.mjs": {
    "bytes": 2573,
    "sha256": "98f8974f0d1c00c1f77eb4b17be2ded3a0058b7897d2c4cc1d15cc033de2d527",
    "alternates": [
      {
        "bytes": 2631,
        "sha256": "e42c79317dd51c7045eabf2f63a2b56aa6fd30b32c3c81dbeffc516bb3166c2d"
      }
    ]
  },
  "src/study-report.mjs": {
    "bytes": 5087,
    "sha256": "c2f824d0b6d3d581be285f5a124219ab1a8d905dc41509cfc32ed8fc48a66152",
    "alternates": [
      {
        "bytes": 5121,
        "sha256": "5a544d95bd14663a938bfefd794e492aa972a0f324136718fb6d577052291edd"
      }
    ]
  },
  "src/ui.mjs": {
    "bytes": 7301,
    "sha256": "0fd1e4c46b0a104cb744ee24ec52b9b6e238f5f172067c8aebdfc67fc0d3ce7f",
    "alternates": [
      {
        "bytes": 7426,
        "sha256": "0ea9cd67dcd928470f632bac905a551964f052df5656eb4afc57bd2a1b9337d3"
      }
    ]
  },
  "src/uncertainty.mjs": {
    "bytes": 3368,
    "sha256": "7a6d5342207fb769b83baaec1550ca5e877e1dbb12086af61523f8166c290624",
    "alternates": [
      {
        "bytes": 3437,
        "sha256": "6d5825d8cb12d3eca0c3dc4c19a661cc945fd0f5f547c81bb6689931c4574ec3"
      }
    ]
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
    "sha256": "1ec2f571432b736f24f55c3f7a5b2c717c0f97cd1e5803c24c6c1d9120d019b0",
    "alternates": [
      {
        "bytes": 6619,
        "sha256": "48493e1fac2652954c866563878bdbaecaad6166d43fb903a15acefb84c66103"
      }
    ]
  },
  "src/vendor/engine-manifest.mjs": {
    "bytes": 6420,
    "sha256": "6e2eaf40f33faee108d5e1f83fe84d05c4d0729a1712f46f4c54ecb070e3de9a",
    "alternates": [
      {
        "bytes": 6642,
        "sha256": "291aba7c47f7582be79c6e72587f48671f779381dfc28c334801d6bed8d6a27d"
      }
    ]
  },
  "src/vendor/highs.mjs": {
    "bytes": 168194,
    "sha256": "2ff9053ac85e9474a4ad9b373c5ed85b71e3c49c549b61d4551301debb6bbaf5",
    "alternates": [
      {
        "bytes": 168196,
        "sha256": "3b3e8d246c34b5210b5be571cc357cc8a37f83ba93956ccde6c2b217d4dfd8c8"
      }
    ]
  },
  "src/vendor/licenses/HiGHS-THIRD-PARTY.md": {
    "bytes": 2522,
    "sha256": "a93082ab82d5f0a01c86b48a142ccea2ed2175f7dccb9e95a04770f4e2ae39a2",
    "alternates": [
      {
        "bytes": 2600,
        "sha256": "52979632c5d3cc026f36730eae2b112ace72eb2f0792feb0591036e9c16e4aee"
      }
    ]
  },
  "src/weather-canberra.mjs": {
    "bytes": 1334,
    "sha256": "2a1d53492cb80ba9a83def5020624b6156064293bb7ca38365f19f54efb9b155",
    "alternates": [
      {
        "bytes": 1336,
        "sha256": "e6726d0fc6adcd8615f927f5b8de40e37ff4e8aeae0662b1a9b1361bebf36897"
      }
    ]
  },
  "src/weather-data.mjs": {
    "bytes": 5582,
    "sha256": "f0479773013848b382fec2685d1e31e84311b53cfaf10ee8c58be657543a4404",
    "alternates": [
      {
        "bytes": 5636,
        "sha256": "7e602efcb28287736c9a42c69791bac922b041ce8e4853321c21de21762d8cda"
      }
    ]
  },
  "src/worker.mjs": {
    "bytes": 3690,
    "sha256": "1c24b4f34c8ed9ff180c324cbad84e9f9a20f4d2397ae3b2c475cebb4dc58937",
    "alternates": [
      {
        "bytes": 3755,
        "sha256": "f76ee326c50c7a1c51c29d071200a2249e23bf2accec93124526efc6c75d6b54"
      }
    ]
  },
  "src/world-land.mjs": {
    "bytes": 59156,
    "sha256": "d73720feaf1019db7bba615129275720839cf23c8aa745cc35284b37de43c177",
    "alternates": [
      {
        "bytes": 59158,
        "sha256": "64620d7571d405e37c8b04cf1b46f5a5e2422e164a6fb1177f1909878c401d1b"
      }
    ]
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
async function valid(response,info){
  if(!response?.ok||response.type!=='basic')return false;
  const bytes=await response.clone().arrayBuffer();const allowed=[info,...(info.alternates||[])].filter(x=>x.bytes===bytes.byteLength);
  if(!allowed.length)return false;const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
  return allowed.some(x=>x.sha256===digest);
}
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('fetch',event=>{
  const req=event.request;if(req.method!=='GET'||req.headers.has('Range')||req.headers.has('X-RESCO-Offline-Download'))return;
  const u=new URL(req.url);let key=req.url;
  if(req.mode==='navigate'&&(u.pathname===new URL(SCOPE).pathname||u.pathname===new URL(entry).pathname)&&u.origin===new URL(SCOPE).origin)key=entry;
  const info=urls.get(key);if(!info)return;
  event.respondWith((async()=>{
    // Cache errors must not block ordinary online launch.
    try{const saved=await (await caches.open(CACHE)).match(key);if(await valid(saved,info))return saved;}catch(e){console.warn('RESCO cache read:',e);}
    return fetch(req);
  })());
});
self.addEventListener('message',event=>{
  const port=event.ports[0],data=event.data;if(!port)return;
  const send=message=>port.postMessage({release:RELEASE,...message});
  if(data?.release!==RELEASE||!['plan','status'].includes(data.action)){send({kind:'error',detail:'Wrong release or request'});return;}
  event.waitUntil((async()=>{try{
    if(data.action==='plan'){send({kind:'result',files:FILES});return;}
    const cache=await caches.open(CACHE);let done=0;for(const [url,info] of urls)if(await valid(await cache.match(url),info))done++;
    send({kind:'result',done,total:urls.size,ready:done===urls.size});
  }catch(e){send({kind:'error',detail:String(e.message||e)});}})());
});
