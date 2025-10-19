const { Command } = require('commander');
const fs = require('fs');

const program = new Command();

program
  .requiredOption('-i, --input <path>', 'шлях до файлу, який потрібно прочитати')
  .option('-o, --output <path>', 'шлях до файлу, у який записати результат')
  .option('-d, --display', 'вивести результат у консоль')
  .option('-f, --furnished', 'показати лише будинки зі статусом "furnished"')
  .option('-p, --price <value>', 'показати лише будинки з ціною меншою за вказану')
  .configureOutput({
    outputError: (str, write) => {
      if (str.includes("option '-i, --input <path>'")) {
        write('Будь ласка, вкажіть вхідний файл\n');
      } else {
        write(`Помилка: ${str}\n`);
      }
    },
  });

program.parse(process.argv);
const args = program.opts();

if (!fs.existsSync(args.input)) {
  console.error('Не знайдено вхідний файл');
  process.exit(1);
}

let dataRaw = fs.readFileSync(args.input, 'utf-8');

if (!dataRaw.trim().startsWith('[')) {
  const fixed = `[${dataRaw
    .split('\n')
    .filter(line => line.trim())
    .map(line => line.trim().endsWith(',') ? line.trim() : line.trim() + ',')
    .join('\n')
    .replace(/,+$/, '')}]`;
  fs.writeFileSync(args.input, fixed, 'utf-8');
  dataRaw = fixed;
}

let data;
try {
  data = JSON.parse(dataRaw);
} catch {
  console.error('Помилка читання JSON');
  process.exit(1);
}

if (args.furnished) {
  data = data.filter(h => h.furnishingstatus?.toLowerCase() === 'furnished');
}

if (args.price) {
  const limit = Number(args.price);
  if (isNaN(limit)) {
    console.error('Значення параметра --price має бути числом');
    process.exit(1);
  }
  data = data.filter(h => Number(h.price) < limit);
}

const result = data.map(h => `${h.price ?? 'N/A'} ${h.area ?? 'N/A'}`);

if (args.display) {
  console.log(result.join('\n'));
}

if (args.output) {
  fs.writeFileSync(args.output, JSON.stringify(result, null, 2), 'utf-8');
}
