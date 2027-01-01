// Prints everything that needs a recording, as JSON, for record.py
console.log(JSON.stringify(require('../speech.js').packs(require('../rules.js').PROJECTS)));
