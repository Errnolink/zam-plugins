// What each card option does, in a sentence, for the card details a long press opens.
import { KIND_NAME, optName } from "../rules.js";

const plural = (n, word) => n + " " + word + (n === 1 ? "" : "s");
const hexes = (n) => (n === 1 ? "1 hex" : n + " hexes");

/** What an option does when played, with its number filled in. */
export function optionText(o) {
    const n = o.n;
    switch (o.k) {
        case "move":
            return "The dragon walks up to " + hexes(n) + ", or stays put. Not while netted, or once the Move row is full.";
        case "flight":
            return "The dragon flies to any empty hex. Not while netted, or once the Flight row is full.";
        case "bite":
            return "The dragon bites one dwarf next to it: " + plural(n, "wound") + ".";
        case "fire":
            return "The dragon breathes fire along one straight line: every dwarf in it takes " + plural(n, "wound") + ". Not once the Fire row is full.";
        case "guard":
            return "Blocks one hit on the dragon. Played as an answer to an attack; it costs no action.";
        case "step":
            return "One dwarf moves up to " + hexes(n) + ".";
        case "march":
            return "One or two dwarves move, each up to " + hexes(n) + ".";
        case "strike":
            return "A dwarf next to the dragon strikes it: " + plural(n, "wound") + ".";
        case "rally":
            return "Up to two dwarves next to the dragon strike it: 1 wound each.";
        case "crossbow":
            return "The Archer shoots the dragon along a clear straight line: " + plural(n, "wound") + ".";
        case "net":
            return "The Netter pins the dragon: it cannot move or fly until it spends a whole turn breaking free.";
        case "shield":
            return "Blocks one hit on a dwarf. Played as an answer to an attack; it costs no action.";
        default:
            return KIND_NAME[o.k] || optName(o);
    }
}
