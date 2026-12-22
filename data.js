// Veškerý obsah hry, který se dá měnit bez zásahu do kódu.
const DATA = {
  hero: {
    name: "Barbar Bary",
    face: "tvare/bary.webp",
    look: { hero: true, sleepy: true, skin: "#c68c62", hair: "#3f2618", style: "braids", helmet: "horns", helmetColor: "#f4f1f2", coat: "#8a5a35", glasses: false },
    tired: ["Achjooo, už bych dala spink", "Zavřu oči jen na pět minut…", "Baterky na nule, statika spánku se hroutí.", "Spánek je přeci stejně důležitej jako nosná konstrukce."],
    sleep: ["Zdá se ti o turbozrajícím betonu", "Budík odložen. Po osmé.", "Chrápeš v rytmu Leošovy symfonie.", "Ve snu máš hotovou bakalářku.", "Už jsi vytuhlá jako základová deska."],
    wake: [
      { steps: 7, text: "Vyspaná? Vlastně vůbec." },
      { steps: 8, text: "Dneska to půjde. Ale tak 7 kroků, než zase usnu." },
      { steps: 6, text: "Už jsem zase zaspala" },
      { steps: 7, text: "Ještě pět minut… možná pět hodin" }
    ]
  },

  // Sem přijde odkaz na úložiště a závěrečný vzkaz.
  gift: {
    url: "https://drive.google.com/file/d/1gYa6OdLhNx88DVMhYzAe1EQuAnmSAhQO/view?usp=sharing",
    message: "Došla jsi až do Tlumačova, přečetla všechny knihy a porazila všechny nepřátele. Tady je tvůj vánoční dárek."
  },

  // Protivníci v pořadí, v jakém je hráčka potká.
  enemies: [
    {
      name: "Kuřecí Vejvar", subject: "Zděné konstrukce", color: "#2f6db5",
      face: { head: "tvare/vejvar-hlava.webp", body: "suit", src: "tvare/vejvar.webp", w: 616, h: 610, mouth: [308, 414] },
      look: { skin: "#f0b58e", hair: "#aeb4bd", style: "bald", glasses: true, coat: "#23568f", tie: "#1d2230" },
      hello: "Vítejte u mého talíře, tedy mostu. Bez pořádného základu nebude ani vývar, ani zeď.",
      weak: "Zatím jste jen teplá voda. Vraťte se, až trochu zkoncentrujete vědomosti.",
      right: ["Silné jako vývar od babičky!", "Převázáno jedna báseň.", "Tahle odpověď má šťávu."],
      wrong: ["To je stejně nahovno jako pytlíková polévka.", "Kdyby bylo zdivo stejně kvalitní, jako tvá odpověď, už by spadlo do nudlí", "Moc vody, málo masa."],
      lost: "Dovařil jsem. Most je váš! A nezapomeňte si nudle!",
      lessons: [
        { title: "Proč se zdivo převazuje",
          text: "Zdivo tvoří zdicí prvky spojené maltou. Svislé spáry v sousedních vrstvách nesmějí ležet nad sebou, jinak se stěna chová jako řada samostatných sloupků. Převazba roznáší zatížení a drží stěnu pohromadě. Podle Eurokódu 6 mají prvky vysoké nejvýše 250 mm přesahovat aspoň o 0,4násobek své výšky, nejméně však o 40 mm.",
          q: "Zdicí prvek je vysoký 240 mm. Jaká je nejmenší převazba?",
          a: ["96 mm", "40 mm", "24 mm", "240 mm"] },
        { title: "Co dělá zdivo pevným",
          text: "Pevnost zdiva v tlaku závisí na pevnosti zdicích prvků a malty. Pro obyčejnou maltu ji Eurokód 6 počítá jako f = K · fb^0,7 · fm^0,3, kde fb patří prvkům a fm maltě. Prvky mají vyšší exponent, takže rozhodují víc. Zdivo je přitom slabší než samotné cihly, protože malta ve spárách se pod tlakem roztahuje do stran a cihly příčně trhá.",
          q: "Co ovlivní pevnost zdiva v tlaku nejvíc?",
          a: ["Pevnost zdicích prvků", "Pevnost malty", "Tloušťka omítky", "Barva cihel"] },
        { title: "Štíhlá stěna vybočí",
          text: "Stěna namáhaná tlakem nemusí selhat rozdrcením, může i vybočit do strany. Citlivost na vybočení popisuje štíhlostní poměr, tedy účinná výška dělená účinnou tloušťkou. U stěn zatížených převážně svisle nemá podle Eurokódu 6 překročit 27. Účinnou výšku zmenší stropy a příčné stěny, které stěnu podepřou.",
          q: "Stěna má účinnou výšku 2,7 m a účinnou tloušťku 0,3 m. Jaký má štíhlostní poměr?",
          a: ["9", "0,81", "27", "90"] }
      ]
    },
    {
      name: "Kabát", subject: "Betonové konstrukce", color: "#b0453a",
      face: { head: "tvare/kabat-hlava.webp", body: "vest", src: "tvare/kabat.webp", w: 616, h: 638, mouth: [287, 446] },
      look: { skin: "#efb48f", hair: "#8a5a35", style: "short", beard: true, helmet: "hard", helmetColor: "#e2382c", vest: true, coat: "#c9e01f" },
      hello: "Helmu máte, to je dobrý začátek. Teď uvidíme, jestli pod ní máte i místo mozku betonovou kosku",
      weak: "Ještě jsem z vás neztvrdnul (haha). Oblečte si pár znalostí a přijďte zas.",
      right: ["Pevnostní třída nejvyšší!", "Dobře zhutněno.", "Tohle odbedním bez obav."],
      wrong: ["Štěrkové hnízdo. A ne v betonu.", "Tohle by prasklo ještě v bednění.", "Kdo vám do hlavy dolil vodu?"],
      lost: "Kabát na věšák, vyhrála jste. Projděte.",
      lessons: [
        { title: "Proč beton potřebuje ocel",
          text: "Beton snese velký tlak, ale jeho pevnost v tahu je zhruba jen desetina pevnosti v tlaku. Tah proto přebírá ocelová výztuž. U prostého nosníku je tažený spodní okraj, a tak hlavní výztuž leží dole. U spojitého nosníku se nad vnitřní podporou znaménko momentu otočí, tažený je horní okraj a výztuž patří nahoru. Oba materiály spolupracují i díky podobné teplotní roztažnosti.",
          q: "Kam patří hlavní tahová výztuž nad vnitřní podporou spojitého nosníku?",
          a: ["K hornímu okraji", "K dolnímu okraji", "Doprostřed výšky", "Žádná tam není potřeba"] },
        { title: "Co říká značka C30/37",
          text: "Pevnostní třída betonu má dvě čísla. První je charakteristická pevnost v tlaku měřená na válcích, druhé je pevnost měřená na krychlích. Obě jsou v MPa a běžně se vztahují ke stáří 28 dní. Krychle vychází pevnější, protože ji desky lisu brání v příčném roztažení. Do výpočtu vstupuje válcová pevnost, kterou pro návrh ještě dělíme součinitelem 1,5.",
          q: "Co znamená číslo 37 ve značce C30/37?",
          a: ["Krychelnou pevnost v tlaku v MPa", "Válcovou pevnost v tlaku v MPa", "Pevnost v tahu v MPa", "Počet dní do odbednění"] },
        { title: "Voda, cement a krytí",
          text: "Vodní součinitel je poměr hmotnosti vody a cementu. Přebytečná voda se časem odpaří a zanechá póry, takže beton má nižší pevnost i trvanlivost. Tekutost proto zvyšujeme plastifikátorem, ne hadicí. Výztuž navíc chrání krycí vrstva betonu. Brání korozi, zajišťuje soudržnost oceli s betonem a pomáhá při požáru.",
          q: "Někdo na stavbě dolije do hotové směsi vodu, aby lépe tekla. Co tím způsobí?",
          a: ["Nižší pevnost i trvanlivost", "Vyšší pevnost", "Lepší ochranu výztuže", "Jen rychlejší tuhnutí"] }
      ]
    },
    {
      name: "Krysák", subject: "Ocelové konstrukce", color: "#5d6b78",
      face: { head: "tvare/krysa-hlava.webp", body: "shirt", src: "tvare/krysa.webp", w: 616, h: 594, mouth: [306, 385] },
      look: { skin: "#edb794", hair: "#6b4028", style: "bald", beard: true, glasses: true, coat: "#6f9be0", tie: "#5583cc" },
      hello: "Dál se dostane jen ten, kdo se neohne.",
      weak: "Na mé otázky jste zatím moc tenký plech. Dočtěte a vraťte se.",
      right: ["Pevná jako S355!", "Svar bez vady.", "To drží, ani šroub nepovolil."],
      wrong: ["Slyším boulení stojiny.", "Tenhle spoj bych nepodepsal.", "Vybočila jste. A to dost."],
      lost: "Dosáhl jsem meze kluzu. Lávka je volná.",
      lessons: [
        { title: "Co prozradí značka S235",
          text: "Číslo ve značce konstrukční oceli udává nejmenší mez kluzu v MPa pro malé tloušťky. S355 tedy unese vyšší napětí než S235. Modul pružnosti je ale u všech běžných konstrukčních ocelí stejný, asi 210 GPa. Pevnější ocel proto zvýší únosnost, ale tuhost nosníku nezmění. O průhybu rozhoduje tvar průřezu.",
          q: "Nosník z S235 vyměníte za stejný profil z S355. Co udělá průhyb v pružné oblasti?",
          a: ["Zůstane stejný", "Klesne o třetinu", "Klesne na polovinu", "Vzroste"] },
        { title: "Když se prut vyhne",
          text: "Štíhlý tlačený prut může vybočit dřív, než napětí dosáhne meze kluzu. Říká se tomu vzpěr. Pružná kritická síla podle Eulera je N = π²·E·I / L², kde L je vzpěrná délka. Ta závisí na uložení konců. Protože je v rovnici na druhou, má mezilehlé podepření prutu velký účinek.",
          q: "Vzpěrná délka prutu se zdvojnásobí. Co se stane s Eulerovou kritickou silou?",
          a: ["Klesne na čtvrtinu", "Klesne na polovinu", "Nezmění se", "Vzroste dvakrát"] },
        { title: "Čtyři třídy průřezu",
          text: "Tenké stěny ocelového průřezu se mohou pod tlakem samy vyboulit. Eurokód 3 proto průřezy dělí do čtyř tříd. Třída 1 vytvoří plastický kloub s dostatečným natočením, třída 2 dosáhne plastického momentu, ale natočí se málo. U třídy 3 dosáhnou meze kluzu jen krajní vlákna. U třídy 4 přijde boulení ještě před tím.",
          q: "U které třídy se stěny vyboulí dřív, než krajní vlákna dosáhnou meze kluzu?",
          a: ["U třídy 4", "U třídy 1", "U třídy 2", "U třídy 3"] }
      ]
    },
    {
      name: "Pašour", subject: "Pozemní stavby a stavební fyzika", color: "#3f7d4e",
      face: { head: "tvare/pasour-hlava.webp", body: "sweater", src: "tvare/pasour.webp", w: 616, h: 585, mouth: [308, 381] },
      look: { skin: "#f0c3a0", hair: "#33281f", style: "short", glasses: true, coat: "#20242f" },
      hello: "Dobrý deen?! Tak jste došla až ke mně. Teď teprve začíná pořádný souboj. Kalkulačku použít můžete, naději ale ani tak nemáte.",
      weak: "S tímhle ke mně nechoďte. Čtyři knihy, všechny, a pak si promluvíme.",
      right: ["Hm. Správně.", "To jsem nečekal. Dál.", "Dobře. Zatím.", "I tohle víte?"],
      wrong: ["Tudy uniká teplo. Ale ne tolik jako body.", "Odvolání se nepřipouští.", "Tohle by nezachránila ani parozábrana."],
      lost: "Uznávám porážku. Tlumačov je za kopcem, běžte si pro dárek!",
      lessons: [
        { title: "Součinitel U do posledního odporu",
          text: "Tepelný odpor vrstvy je R = d / λ, kde d je tloušťka v metrech. Odpory vrstev sečteme a přidáme odpory při přestupu tepla na površích, u stěny 0,13 uvnitř a 0,04 m²·K/W venku. Součinitel prostupu tepla U je převrácená hodnota tohoto součtu. Zdivo samo má odpor malý, hlavní práci odvede izolace.",
          q: "Zdivo má R = 0,5 m²·K/W, izolace je tlustá 0,16 m s λ = 0,04 W/(m·K). Jaké je U stěny včetně přestupů?",
          a: ["0,21 W/(m²·K)", "0,25 W/(m²·K)", "0,17 W/(m²·K)", "4,67 W/(m²·K)"] },
        { title: "Pára a difuzní tloušťka",
          text: "Odpor vrstvy proti vodní páře popisuje ekvivalentní difuzní tloušťka sd = μ · d. Říká, jak silná vrstva vzduchu by páru brzdila stejně. Faktor μ je číslo bez jednotky a d dosazujeme v metrech. Parozábrana s vysokým sd patří na vnitřní, teplou stranu izolace. Směrem ven má difuzní odpor vrstev klesat.",
          q: "Fólie má tloušťku 0,2 mm a μ = 500 000. Jaká je její difuzní tloušťka sd?",
          a: ["100 m", "10 m", "1 000 m", "0,1 m"] },
        { title: "Zateplení zevnitř",
          text: "U památkových domů někdy nelze zateplit fasádu a izolace přijde dovnitř. Původní zdivo pak zůstane v zimě studené, může promrzat a na jeho rozhraní s izolací může kondenzovat pára. Riziko se týká i zhlaví dřevěných trámů uložených ve zdi. Stěna navíc přijde pro místnost o velkou část tepelné akumulace. Proto je nutné pečlivé vlhkostní posouzení.",
          q: "Kde při zateplení zevnitř hrozí kondenzace nejvíc?",
          a: ["Mezi izolací a původním zdivem", "Na vnějším povrchu fasády", "Na vnitřním povrchu omítky", "Nikde, zdivo se prohřeje"] },
        { title: "Dům, který se natahuje",
          text: "Materiály se teplem roztahují a chladem smršťují. Změna délky je ΔL = α · L · ΔT. Pro železobeton se počítá s α přibližně 10 · 10⁻⁶ na kelvin. Když konstrukce nemá kam uhnout, vzniká v ní napětí a trhliny. Dlouhé stavby proto dělíme dilatačními spárami a nosnou konstrukci chráníme izolací na vnější straně.",
          q: "Železobetonová konstrukce dlouhá 40 m se ohřeje o 30 K. O kolik se volně prodlouží?",
          a: ["12 mm", "1,2 mm", "4 mm", "120 mm"] }
      ]
    }
  ]
};
