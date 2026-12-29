import type { Text } from "./i18n";

const again = (first: Text, second: Text, third: Text) => [first, second, third];
/** What each labelled part of a drawing is, keyed by its English label. A list is for parts that come more than once. */
const notes: Record<string, Text | Text[]> = {
  High: again(
    { en: "Buyers push price up to here. Then sellers step in and push it back.", hinglish: "Buyers price ko yahan tak le aaye. Phir sellers aaye aur wapas dhakel diya." },
    { en: "Buyers try again, and sellers stop them again. Is this high higher or lower than the last? That tells you who is getting stronger.", hinglish: "Buyers ne phir koshish ki, sellers ne phir roka. Yeh high pichhle se upar hai ya neeche? Isse pata chalta hai kaun tagda ho raha hai." },
    { en: "A third high. Every one of them is a place where sellers stepped in.", hinglish: "Teesra high. Har high woh jagah hai jahan sellers aa gaye." },
  ),
  Low: again(
    { en: "Price drops to here, then buyers step in.", hinglish: "Price yahan tak gira, phir buyers aa gaye." },
    { en: "Sellers push again, and buyers catch it again. Is this low higher or lower than the last one?", hinglish: "Sellers ne phir dabaya, buyers ne phir sambhala. Yeh low pichhle se upar hai ya neeche?" },
    { en: "A third low. Buyers have turned up here every time so far.", hinglish: "Teesra low. Ab tak har baar buyers yahan aaye hain." },
  ),
  Breakout: { en: "Buyers push through, and the candle closes above the line. Only the close counts, not a short poke. This is the signal.", hinglish: "Buyers ne zor lagaya aur candle line ke upar band hui. Sirf chhoona nahi, band hona ginta hai. Yahi signal hai." },
  Breakdown: { en: "Sellers push through, and the candle closes below the line. Only the close counts, not a short poke. This is the signal.", hinglish: "Sellers ne zor lagaya aur candle line ke neeche band hui. Sirf chhoona nahi, band hona ginta hai. Yahi signal hai." },
  Pole: { en: "One side rushes in and the other steps out of the way. This fast run is called the pole.", hinglish: "Ek side tezi se ghusti hai, doosri raaste se hat jaati hai. Is tez chaal ko pole kehte hain." },
  Flag: { en: "The rush stops. Early traders take their profit and few others push hard, so price drifts between two lines.", hinglish: "Bhaag-daud ruki. Pehle aaye log munafa lete hain, baaki zor nahi lagate, isliye price do lines ke beech sarakta hai." },
  Pennant: { en: "The rush stops. Buyers and sellers each push a little less every time, so the two lines close in.", hinglish: "Bhaag-daud ruki. Buyers aur sellers har baar thoda kam zor lagate hain, isliye dono lines paas aati hain." },
  Neckline: { en: "The line both sides are watching. Until a candle closes past it, nothing has been decided.", hinglish: "Is line par dono side ki nazar hai. Jab tak candle iske paar band na ho, kuch tay nahi hua." },
  "Left shoulder": { en: "The first push and the first pullback. Nothing special yet.", hinglish: "Pehla zor aur pehli wapsi. Abhi kuch khaas nahi." },
  Head: { en: "The biggest push of the three. Then price comes all the way back.", hinglish: "Teeno mein sabse bada zor. Phir price poora wapas aata hai." },
  "Right shoulder": { en: "One more push, and it falls short of the head. The side that was winning looks tired.", hinglish: "Ek aur zor, par sir tak nahi pahuncha. Jo jeet raha tha, woh thaka lagta hai." },
  Cup: { en: "The turn is slow and round. No panic, just one side running out of force.", hinglish: "Mod dheere aur gol hai. Ghabrahat nahi, bas ek side ka dum khatam." },
  Handle: { en: "One small step back before the rim. It should be much smaller than the cup.", hinglish: "Kinaare se pehle ek chhota kadam peeche. Yeh cup se bahut chhota hona chahiye." },
  "Slow turn": { en: "No single candle marks the turn. The slope just bends, a little at a time.", hinglish: "Koi ek candle mod nahi dikhati. Dhalaan thodi thodi karke mudti hai." },
  "Almost no body": { en: "It closes almost where it opened. All that fighting, and nobody won.", hinglish: "Jahan khuli, lagbhag wahin band. Itni ladai, aur koi nahi jeeta." },
  "Small body": { en: "Open and close sit close together. The story is in the wicks.", hinglish: "Open aur close paas paas hain. Kahani wicks mein hai." },
  "Long lower wick": { en: "Sellers dragged price far down. Buyers dragged it back before the close.", hinglish: "Sellers price ko door neeche le gaye. Band hone se pehle buyers wapas le aaye." },
  "Long upper wick": { en: "Buyers pushed price far up. Sellers knocked it back before the close.", hinglish: "Buyers price ko door upar le gaye. Band hone se pehle sellers ne wapas gira diya." },
  "Long wicks both sides": { en: "Both sides had their moment, and both lost it before the close.", hinglish: "Dono side ko mauka mila, aur band hone se pehle dono ne kho diya." },
  "All body, no wick": { en: "One side held it from the open to the close and gave nothing back.", hinglish: "Open se close tak ek hi side haavi rahi, kuch wapas nahi diya." },
  "Small green candle": { en: "A small win for buyers. It looks like more of the same.", hinglish: "Buyers ki chhoti jeet. Lagta hai wahi chalta rahega." },
  "Red body swallows it": { en: "One red candle covers the whole green body. Sellers took back everything, and more.", hinglish: "Ek red candle ne poori green body dhak li. Sellers ne sab wapas liya, aur zyada bhi." },
  "Small red candle": { en: "A small win for sellers. It looks like more of the same.", hinglish: "Sellers ki chhoti jeet. Lagta hai wahi chalta rahega." },
  "Green body swallows it": { en: "One green candle covers the whole red body. Buyers took back everything, and more.", hinglish: "Ek green candle ne poori red body dhak li. Buyers ne sab wapas liya, aur zyada bhi." },
  "Big green candle": { en: "Buyers have a big candle, right at the end of a climb.", hinglish: "Chadhai ke aakhir mein buyers ki badi candle." },
  "Small red inside it": { en: "The next body fits inside the last one. The push has gone quiet.", hinglish: "Agli body pichhli ke andar samaa gayi. Zor shaant pad gaya." },
  "Big red candle": { en: "Sellers have a big candle, right at the end of a fall.", hinglish: "Girawat ke aakhir mein sellers ki badi candle." },
  "Small green inside it": { en: "The next body fits inside the last one. The push has gone quiet.", hinglish: "Agli body pichhli ke andar samaa gayi. Zor shaant pad gaya." },
  "Strong green candle": { en: "Buyers finish the candle well on top.", hinglish: "Buyers ne candle aaram se jeeti." },
  "Closes below the middle": { en: "The next one closes below the halfway mark of that green body. Over half the gain is gone.", hinglish: "Agli candle us green body ke aadhe se neeche band hui. Aadhe se zyada fayda gaya." },
  "Strong red candle": { en: "Sellers finish the candle well on top.", hinglish: "Sellers ne candle aaram se jeeti." },
  "Closes above the middle": { en: "The next one closes above the halfway mark of that red body. Over half the loss is back.", hinglish: "Agli candle us red body ke aadhe se upar band hui. Aadhe se zyada nuksaan wapas." },
  "Buyers in charge": { en: "A big green candle. The climb looks healthy.", hinglish: "Badi green candle. Chadhai sehatmand lagti hai." },
  "Sellers in charge": { en: "A big red candle. The fall looks healthy.", hinglish: "Badi red candle. Girawat poore zor par lagti hai." },
  Pause: { en: "A tiny body. For one candle, nobody is in charge.", hinglish: "Chhoti si body. Ek candle ke liye koi haavi nahi." },
  "Sellers answer": { en: "A red candle closes deep inside the first one. The pause has an answer.", hinglish: "Red candle pehli candle ke andar gehre tak band hui. Thehraav ko jawaab mil gaya." },
  "Buyers answer": { en: "A green candle closes deep inside the first one. The pause has an answer.", hinglish: "Green candle pehli candle ke andar gehre tak band hui. Thehraav ko jawaab mil gaya." },
  One: { en: "The first strong close against the earlier move.", hinglish: "Pehli chaal ke khilaaf pehla tagda close." },
  Two: { en: "A second one, closing further along than the first.", hinglish: "Doosri candle, pehli se aage band hui." },
  Three: { en: "Three in a row, each further than the last. Much of the move is already behind you.", hinglish: "Lagataar teen, har ek pichhli se aage. Chaal ka bada hissa nikal chuka hai." },
  "First low": { en: "Price finds a floor here and closes away from it.", hinglish: "Price ko yahan zameen mili aur woh usse door band hua." },
  "Same low again": { en: "The next candle stops at almost the same price.", hinglish: "Agli candle lagbhag usi price par ruk gayi." },
  "First high": { en: "Price finds a ceiling here and closes away from it.", hinglish: "Price ko yahan chhat mili aur woh usse door band hua." },
  "Same high again": { en: "The next candle stops at almost the same price.", hinglish: "Agli candle lagbhag usi price par ruk gayi." },
};

/** `nth` counts how often this label came before on the same drawing. */
export function partNote(label: string, nth: number): Text | null {
  const note = notes[label];
  return Array.isArray(note) ? note[Math.min(nth, note.length - 1)] : (note ?? null);
}
