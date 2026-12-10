import { fetchJson } from "./net";
import type { LangId, Mask } from "./types";

/** Subjects checked against the actual drawing and its printed caption.
 * Unreviewed Navigator detections can be photographs or adverts: not quiz answers.
 */
type L = Record<LangId, string>;
type D = Record<LangId, [string, string, string]>;
export const REVIEWED_CARTOONS: Record<string, { answer: L; explanation: L; masks: Mask[]; decoys: D }> = {
  "iune_headline_ver02/data/sn92053240/00295873012/1917081601/0231": {
    answer: { fr: "L'Oncle Sam face à la tyrannie", en: "Uncle Sam facing tyranny", de: "Uncle Sam gegen die Tyrannei" },
    explanation: { fr: "L'Oncle Sam fait face à un guerrier dont le bouclier porte « Tyranny », dans un dessin publié pendant la Première Guerre mondiale.", en: "Uncle Sam faces a warrior with a shield labelled Tyranny in a First World War cartoon.", de: "Uncle Sam steht in einer Karikatur des Ersten Weltkriegs einem Krieger mit dem Schild Tyranny gegenüber." },
    masks: [{ x: 0, y: .02, w: 1, h: .06 }],
    decoys: { fr: ["John Bull face au Kaiser", "Marianne face à la Prusse", "L'Oncle Sam et la prohibition"], en: ["John Bull facing the Kaiser", "Marianne facing Prussia", "Uncle Sam and Prohibition"], de: ["John Bull gegen den Kaiser", "Marianne gegen Preußen", "Uncle Sam und die Prohibition"] },
  },
  "mohi_dagwood_ver01/data/sn90061308/00294555808/1909082001/0264": {
    answer: { fr: "Theodore Roosevelt et les trusts", en: "Theodore Roosevelt and the trusts", de: "Theodore Roosevelt und die Trusts" },
    explanation: { fr: "Roosevelt chasse des hippopotames et se souvient de ses affrontements avec les trusts du pétrole, du rail et du bœuf, nommés dans la bulle.", en: "Roosevelt hunts hippos and recalls battles with the oil, railroad and beef trusts, labelled in his thought bubble.", de: "Roosevelt jagt Flusspferde und erinnert sich an die in der Gedankenblase benannten Öl-, Eisenbahn- und Fleischtrusts." },
    masks: [{ x: 0, y: .92, w: 1, h: .08 }],
    decoys: { fr: ["William H. Taft et les tarifs douaniers", "Woodrow Wilson et la Réserve fédérale", "J. P. Morgan et Wall Street"], en: ["William H. Taft and the tariff", "Woodrow Wilson and the Federal Reserve", "J. P. Morgan and Wall Street"], de: ["William H. Taft und die Zölle", "Woodrow Wilson und die Federal Reserve", "J. P. Morgan und die Wall Street"] },
  },
  "mnhi_onamia_ver01/data/sn90059522/00206536822/1895030501/0050": {
    answer: { fr: "L'Oncle Sam — les États-Unis", en: "Uncle Sam — the United States", de: "Uncle Sam — die Vereinigten Staaten" },
    explanation: { fr: "L'Oncle Sam, reconnaissable à son chapeau étoilé, examine des projets monétaires devant le Congrès.", en: "Uncle Sam, wearing his star-spangled hat, examines monetary bills outside Congress.", de: "Uncle Sam prüft mit seinem Sternenhut Währungsvorlagen vor dem Kongress." },
    masks: [{ x: 0, y: .96, w: 1, h: .04 }],
    decoys: { fr: ["John Bull — le Royaume-Uni", "Columbia — l'Amérique", "Le Tammany Tiger — New York"], en: ["John Bull — the United Kingdom", "Columbia — America", "The Tammany Tiger — New York"], de: ["John Bull — das Vereinigte Königreich", "Columbia — Amerika", "Der Tammany-Tiger — New York"] },
  },
  "ndhi_jemhadar_ver01/data/sn85042243/00383346113/1936012501/0202": {
    answer: { fr: "Franklin D. Roosevelt", en: "Franklin D. Roosevelt", de: "Franklin D. Roosevelt" },
    explanation: { fr: "Roosevelt est représenté à gauche ; le passant compare ses résolutions personnelles au budget présidentiel.", en: "Roosevelt stands on the left; a passer-by compares personal resolutions with the presidential budget.", de: "Roosevelt steht links; ein Passant vergleicht seine Vorsätze mit dem Präsidentenhaushalt." },
    masks: [{ x: .605, y: .16, w: .21, h: .026 }],
    decoys: { fr: ["Herbert Hoover", "Alfred M. Landon", "Huey Long"], en: ["Herbert Hoover", "Alfred M. Landon", "Huey Long"], de: ["Herbert Hoover", "Alfred M. Landon", "Huey Long"] },
  },
  "vtu_iceberg_ver01/data/sn86071593/00415628596/1922080701/0250": {
    answer: { fr: "L'intervention fédérale dans le conflit du charbon", en: "Federal intervention in the coal dispute", de: "Bundesintervention im Kohlekonflikt" },
    explanation: { fr: "L'Oncle Sam menace d'intervenir entre le propriétaire de la mine et le mineur : les trois rôles sont inscrits sur le dessin.", en: "Uncle Sam threatens intervention between a coal-mine owner and a miner; the roles are labelled in the drawing.", de: "Uncle Sam droht zwischen Bergwerksbesitzer und Bergarbeiter einzugreifen; die Rollen sind beschriftet." },
    masks: [],
    decoys: { fr: ["La grève des chemins de fer de 1922", "La prohibition de l'alcool", "Les tarifs douaniers Fordney-McCumber"], en: ["The 1922 railroad strike", "Alcohol prohibition", "The Fordney–McCumber tariff"], de: ["Der Eisenbahnstreik von 1922", "Die Alkoholprohibition", "Der Fordney-McCumber-Zoll"] },
  },
  "ohi_cousteau_ver02/data/sn84028272/0029602806A/1899011801/0685": {
    answer: { fr: "William Jennings Bryan face à l'Oncle Sam", en: "William Jennings Bryan facing Uncle Sam", de: "William Jennings Bryan vor Uncle Sam" },
    explanation: { fr: "Le petit orateur porte le nom « Bryan » ; l'Oncle Sam le regarde à la loupe, sur fond de campagne pour l'argent-métal.", en: "The small orator is labelled Bryan; Uncle Sam examines him with a magnifying glass amid the free-silver campaign.", de: "Der kleine Redner trägt den Namen Bryan; Uncle Sam betrachtet ihn mit einer Lupe im Streit um freie Silberprägung." },
    masks: [{ x: .21, y: .646, w: .064, h: .038 }, { x: 0, y: .925, w: 1, h: .075 }],
    decoys: { fr: ["William McKinley face à l'Oncle Sam", "Grover Cleveland face à l'Oncle Sam", "Mark Hanna face à l'Oncle Sam"], en: ["William McKinley facing Uncle Sam", "Grover Cleveland facing Uncle Sam", "Mark Hanna facing Uncle Sam"], de: ["William McKinley vor Uncle Sam", "Grover Cleveland vor Uncle Sam", "Mark Hanna vor Uncle Sam"] },
  },
};


/**
 * Catalog of newspaper cartoons from the Library of Congress "Newspaper
 * Navigator" dataset (CC0). Crops are served live by the LoC IIIF server.
 */
export interface CartoonEntry {
  /** batch/data/lccn/reel/dateEd/seq — path of the full page. */
  p: string;
  /** ISO date. */
  d: string;
  /** [x, y, w, h] fractions of the page. */
  b: [number, number, number, number];
  /** Newspaper name. */
  n: string;
  /** Place of publication. */
  pl: string;
  /** OCR tokens inside the cartoon (caption words). */
  o: string[];
}

let promise: Promise<CartoonEntry[]> | null = null;
export function loadCartoons(): Promise<CartoonEntry[]> {
  promise ??= fetchJson<CartoonEntry[]>("/data/cartoons.json", 20000).catch((e) => {
    promise = null;
    throw e;
  });
  return promise;
}

function iiifId(pagePath: string): string {
  const [batch, , ...rest] = pagePath.split("/");
  const awardee = (batch ?? "").split("_")[0];
  return `service:ndnp:${awardee}:batch_${batch}:data:${rest.join(":")}`;
}

/** IIIF crop URL of the cartoon region, ~900px wide. */
export function cartoonImageUrl(e: CartoonEntry, width = 900): string {
  const [x, y, w, h] = e.b.map((v) => (v * 100).toFixed(2));
  return `https://tile.loc.gov/image-services/iiif/${iiifId(e.p)}/pct:${x},${y},${w},${h}/${width},/0/default.jpg`;
}

/** Link to the full issue on loc.gov. */
export function cartoonLink(e: CartoonEntry): string {
  const [, , lccn, , dateEd] = e.p.split("/");
  const date = `${dateEd?.slice(0, 4)}-${dateEd?.slice(4, 6)}-${dateEd?.slice(6, 8)}`;
  const ed = Number(dateEd?.slice(8, 10)) || 1;
  return `https://www.loc.gov/resource/${lccn}/${date}/ed-${ed}/?sp=1`;
}

/** Rough aspect (h/w) of the crop: page aspect unknown, assume ~1.5. */
export function cartoonAspect(e: CartoonEntry): number {
  const [, , w, h] = e.b;
  return w > 0 ? (h / w) * 1.5 : 1;
}

/**
 * French satirical drawings (André Gill, 1866–1878) checked visually one by
 * one; images served by Wikimedia Commons (public domain). Masks cover the
 * printed caption and handwritten signatures naming the subject.
 */
export interface FrenchCartoon {
  id: string;
  img: string;
  link: string;
  aspect: number;
  paper: string;
  date: string;
  answer: L;
  explanation: L;
  masks: Mask[];
  decoys: D;
}
const C = "https://thumb.wikimedia.org/wikipedia/commons/thumb/";
const same = (s: string): L => ({ fr: s, en: s, de: s });
const trio = (a: string, b: string, c: string): D => ({ fr: [a, b, c], en: [a, b, c], de: [a, b, c] });
const ex = (fr: string, en: string, de: string): L => ({ fr, en, de });
export const FRENCH_CARTOONS: FrenchCartoon[] = [
  { id: "gill-zola", img: C + "d/d0/M._Emile_Zola%2C_par_Gill%2C_Paris_Mus%C3%A9es_20231023081356.jpg/960px-M._Emile_Zola%2C_par_Gill%2C_Paris_Mus%C3%A9es_20231023081356.jpg", link: "https://commons.wikimedia.org/wiki/File:M._Emile_Zola,_par_Gill,_Paris_Mus%C3%A9es_20231023081356.jpg", aspect: 1.247, paper: "Presse satirique (André Gill)", date: "1878",
    answer: same("Émile Zola"), explanation: ex("Zola, plume à la main, est assis sur les volumes des Rougon-Macquart, dont « L'Assommoir ».", "Zola, quill in hand, sits on volumes of the Rougon-Macquart, including L'Assommoir.", "Zola sitzt mit Feder auf Bänden der Rougon-Macquart, darunter L'Assommoir."),
    masks: [{ x: 0, y: 0, w: 1, h: .075 }], decoys: trio("Gustave Flaubert", "Alphonse Daudet", "Guy de Maupassant") },
  { id: "gill-simon", img: C + "d/d2/L%27EclipseSepti%C3%A8me_Ann%C3%A9eN%C2%B0317Dimanche_22_Novembre_1874Jules_Simon%2C_par_Gill._Paris_Mus%C3%A9es_20231002090553.jpg/960px-L%27EclipseSepti%C3%A8me_Ann%C3%A9eN%C2%B0317Dimanche_22_Novembre_1874Jules_Simon%2C_par_Gill._Paris_Mus%C3%A9es_20231002090553.jpg", link: "https://commons.wikimedia.org/wiki/File:L%27EclipseSepti%C3%A8me_Ann%C3%A9eN%C2%B0317Dimanche_22_Novembre_1874Jules_Simon,_par_Gill._Paris_Mus%C3%A9es_20231002090553.jpg", aspect: 1.434, paper: "L'Éclipse", date: "1874-11-22",
    answer: same("Jules Simon"), explanation: ex("Une de L'Éclipse : Jules Simon, ancien ministre de l'Instruction publique, entouré de ses écrits.", "L'Éclipse front page: Jules Simon, former education minister, surrounded by his writings.", "Titelseite von L'Éclipse: Jules Simon, ehemaliger Unterrichtsminister, umgeben von seinen Schriften."),
    masks: [{ x: 0, y: .212, w: 1, h: .058 }], decoys: trio("Jules Ferry", "Adolphe Thiers", "Jules Favre") },
  { id: "gill-gambetta", img: C + "c/cb/Gill-Gambetta.jpg/960px-Gill-Gambetta.jpg", link: "https://commons.wikimedia.org/wiki/File:Gill-Gambetta.jpg", aspect: 1.479, paper: "L'Éclipse", date: "1871",
    answer: same("Léon Gambetta"), explanation: ex("Une de L'Éclipse : Gambetta, figure républicaine de la défense nationale, chou et chèvre en main.", "L'Éclipse front page: Gambetta, republican leader of national defence, with cabbage and goat.", "Titelseite von L'Éclipse: Gambetta, republikanischer Führer der Landesverteidigung, mit Kohl und Ziege."),
    masks: [{ x: 0, y: .2, w: 1, h: .06 }], decoys: trio("Jules Favre", "Adolphe Thiers", "Henri Rochefort") },
  { id: "gill-courbet", img: C + "c/c9/Gill_Courbet.jpg/960px-Gill_Courbet.jpg", link: "https://commons.wikimedia.org/wiki/File:Gill_Courbet.jpg", aspect: 1.515, paper: "La Lune", date: "1867-06-09",
    answer: same("Gustave Courbet"), explanation: ex("Une de La Lune : le peintre réaliste Courbet, chope de bière à côté, se peint lui-même.", "La Lune front page: the realist painter Courbet, beer mug at hand, paints himself.", "Titelseite von La Lune: der realistische Maler Courbet malt sich selbst, ein Bierkrug daneben."),
    masks: [{ x: 0, y: .28, w: 1, h: .055 }, { x: 0, y: .82, w: 1, h: .18 }], decoys: trio("Édouard Manet", "Gustave Doré", "Honoré Daumier") },
  { id: "gill-rochefort", img: C + "1/19/Gill-_Rochefort.jpg/960px-Gill-_Rochefort.jpg", link: "https://commons.wikimedia.org/wiki/File:Gill-_Rochefort.jpg", aspect: 1.48, paper: "L'Éclipse", date: "1868-06-07",
    answer: same("Henri Rochefort"), explanation: ex("Une de L'Éclipse : Rochefort, fondateur de La Lanterne, pamphlet contre le Second Empire — d'où la lanterne.", "L'Éclipse front page: Rochefort, founder of La Lanterne against the Second Empire — hence the lantern.", "Titelseite von L'Éclipse: Rochefort, Gründer der La Lanterne gegen das Zweite Kaiserreich — daher die Laterne."),
    masks: [{ x: 0, y: .188, w: 1, h: .06 }], decoys: trio("Léon Gambetta", "Jules Vallès", "Émile Ollivier") },
  { id: "gill-dumas", img: C + "7/75/Gill_-_Dumas_P%C3%A8re.jpg/960px-Gill_-_Dumas_P%C3%A8re.jpg", link: "https://commons.wikimedia.org/wiki/File:Gill_-_Dumas_P%C3%A8re.jpg", aspect: 1.538, paper: "La Lune", date: "1866-12-02",
    answer: same("Alexandre Dumas (père)"), explanation: ex("Une de La Lune : Dumas en mousquetaire, clin d'œil aux Trois Mousquetaires, avec son journal.", "La Lune front page: Dumas as a musketeer, nodding to The Three Musketeers, holding his newspaper.", "Titelseite von La Lune: Dumas als Musketier, Anspielung auf Die drei Musketiere."),
    masks: [{ x: 0, y: .285, w: 1, h: .06 }, { x: 0, y: .79, w: 1, h: .14 }], decoys: trio("Victor Hugo", "Théophile Gautier", "Alexandre Dumas fils") },
  { id: "gill-houssaye", img: C + "2/2d/Ars%C3%A8ne_Houssaye_par_Gill.jpg/960px-Ars%C3%A8ne_Houssaye_par_Gill.jpg", link: "https://commons.wikimedia.org/wiki/File:Ars%C3%A8ne_Houssaye_par_Gill.jpg", aspect: 1.163, paper: "L'Éclipse", date: "1868",
    answer: same("Arsène Houssaye"), explanation: ex("L'écrivain Arsène Houssaye, couronné de roses, ancien directeur de la Comédie-Française.", "Writer Arsène Houssaye, crowned with roses, former director of the Comédie-Française.", "Der Schriftsteller Arsène Houssaye, mit Rosen gekrönt, ehemaliger Direktor der Comédie-Française."),
    masks: [{ x: 0, y: 0, w: 1, h: .07 }], decoys: trio("Victor Hugo", "Théophile Gautier", "Sainte-Beuve") },
  { id: "gill-bismarck", img: C + "e/ef/Le_si%C3%A8ge_de_Paris_par_GillLes_conditions_de_Mr._de_Bismarck-Serfez-moi_le_Alsace%2C_le_Lorraine_et_Soizons%2C_et_tes_cic%C3%A2r%2C_Paris_Mus%C3%A9es_20231016161239.jpg/960px-Le_si%C3%A8ge_de_Paris_par_GillLes_conditions_de_Mr._de_Bismarck-Serfez-moi_le_Alsace%2C_le_Lorraine_et_Soizons%2C_et_tes_cic%C3%A2r%2C_Paris_Mus%C3%A9es_20231016161239.jpg", link: "https://commons.wikimedia.org/wiki/File:Le_si%C3%A8ge_de_Paris_par_GillLes_conditions_de_Mr._de_Bismarck-Serfez-moi_le_Alsace,_le_Lorraine_et_Soizons,_et_tes_cic%C3%A2r,_Paris_Mus%C3%A9es_20231016161239.jpg", aspect: 1.526, paper: "Le Siège de Paris (Gill)", date: "1870",
    answer: ex("Bismarck et ses conditions de paix", "Bismarck and his peace terms", "Bismarck und seine Friedensbedingungen"), explanation: ex("Pendant le siège de Paris, Bismarck réclame l'Alsace et la Lorraine et reçoit un coup de pied.", "During the siege of Paris, Bismarck demands Alsace and Lorraine and gets kicked out.", "Während der Belagerung von Paris fordert Bismarck Elsass und Lothringen und wird hinausgetreten."),
    masks: [{ x: 0, y: .85, w: 1, h: .15 }], decoys: { fr: ["Guillaume Ier et l'Empire allemand", "Moltke et l'armée prussienne", "Napoléon III à Sedan"], en: ["Wilhelm I and the German Empire", "Moltke and the Prussian army", "Napoleon III at Sedan"], de: ["Wilhelm I. und das Deutsche Reich", "Moltke und die preußische Armee", "Napoleon III. bei Sedan"] } },
{ id: "gill-rossini", img: C + "9/92/La_Lune_Rossini%2C_par_Gill%2C_Paris_Mus%C3%A9es_20231005152908.jpg/960px-La_Lune_Rossini%2C_par_Gill%2C_Paris_Mus%C3%A9es_20231005152908.jpg", link: "https://commons.wikimedia.org/wiki/File:La_Lune_Rossini,_par_Gill,_Paris_Mus%C3%A9es_20231005152908.jpg", aspect: 1.469, paper: "La Lune", date: "1867-07-07",
    answer: same("Gioachino Rossini"), explanation: ex("Une de La Lune : le compositeur du « Barbier de Séville », lunettes et perruque, avec une lettre autographe de Rossini en bas.", "La Lune front page: the composer of The Barber of Seville, with Rossini's own handwritten letter below.", "Titelseite von La Lune: der Komponist des Barbier von Sevilla, darunter ein handschriftlicher Brief Rossinis."),
    masks: [{ x: 0, y: .235, w: 1, h: .045 }, { x: 0, y: .76, w: 1, h: .24 }], decoys: trio("Giuseppe Verdi", "Jacques Offenbach", "Hector Berlioz") },
  { id: "gill-hugo", img: C + "a/aa/Le_nouveau_livre_de_Victor_Hugo%2C_par_Gill%2C_Paris_Mus%C3%A9es_20231014130435.jpg/960px-Le_nouveau_livre_de_Victor_Hugo%2C_par_Gill%2C_Paris_Mus%C3%A9es_20231014130435.jpg", link: "https://commons.wikimedia.org/wiki/File:Le_nouveau_livre_de_Victor_Hugo,_par_Gill,_Paris_Mus%C3%A9es_20231014130435.jpg", aspect: 1.42, paper: "L'Éclipse", date: "1877",
    answer: same("Victor Hugo"), explanation: ex("Hugo écrit « Histoire d'un crime » sur le coup d'État du 2 Décembre, l'aigle impérial abattu à ses pieds.", "Hugo writes History of a Crime about the 2 December coup, the imperial eagle slain at his feet.", "Hugo schreibt Geschichte eines Verbrechens über den Staatsstreich vom 2. Dezember, der kaiserliche Adler liegt erschlagen."),
    masks: [{ x: 0, y: 0, w: 1, h: .11 }], decoys: trio("Edgar Quinet", "Louis Blanc", "Victor Schœlcher") },
  { id: "gill-daudet", img: C + "4/40/Le_nouveau_n%C3%A9_d%27Alphonse_Daudet%2C_par_Gill._Paris_Mus%C3%A9es_20231014131253.jpg/960px-Le_nouveau_n%C3%A9_d%27Alphonse_Daudet%2C_par_Gill._Paris_Mus%C3%A9es_20231014131253.jpg", link: "https://commons.wikimedia.org/wiki/File:Le_nouveau_n%C3%A9_d%27Alphonse_Daudet,_par_Gill._Paris_Mus%C3%A9es_20231014131253.jpg", aspect: 1.461, paper: "La Lune rousse", date: "1877",
    answer: same("Alphonse Daudet"), explanation: ex("Une de La Lune rousse : l'écrivain porte son « nouveau-né », le roman « Le Nabab » (1877).", "La Lune rousse front page: the writer carries his newborn, the novel Le Nabab (1877).", "Titelseite von La Lune rousse: der Schriftsteller trägt sein Neugeborenes, den Roman Le Nabab (1877)."),
    masks: [{ x: 0, y: .07, w: 1, h: .07 }], decoys: trio("Émile Zola", "Edmond de Goncourt", "Jules Vallès") },
  { id: "gill-menier", img: C + "4/41/M.M%C3%A9nier%2C_par_Gill%2C_Paris_Mus%C3%A9es_20231027105639.jpg/960px-M.M%C3%A9nier%2C_par_Gill%2C_Paris_Mus%C3%A9es_20231027105639.jpg", link: "https://commons.wikimedia.org/wiki/File:M.M%C3%A9nier,_par_Gill,_Paris_Mus%C3%A9es_20231027105639.jpg", aspect: 1.362, paper: "La Lune rousse", date: "1877",
    answer: same("Émile-Justin Menier"), explanation: ex("Le chocolatier et député Menier glisse un sac d'or dans l'urne : la caricature du patron-mécène républicain.", "Chocolate maker and MP Menier slips a bag of gold into the ballot box: the republican industrialist-patron.", "Der Schokoladenfabrikant und Abgeordnete Menier steckt einen Goldsack in die Urne."),
    masks: [{ x: 0, y: 0, w: 1, h: .11 }], decoys: trio("Eugène Schneider", "James de Rothschild", "Aristide Boucicaut") },
];
