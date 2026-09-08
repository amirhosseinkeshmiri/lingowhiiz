import path from "node:path";
import sharp from "sharp";

const codes =
  "us mx pt br tr sa ae ir ua pl nl se no dk fi gr cz sk hu ro bg hr rs si al ba ge am az il in pk bd tw kr th vn id my ph ke tz za af kz uz tm tj mn np lk ie ca".split(
    " ",
  );
const destination = path.resolve("public/images/langs");

await Promise.all(
  codes.map(async (code) => {
    const response = await fetch(
      `https://raw.githubusercontent.com/HatScripts/circle-flags/gh-pages/flags/${code}.svg`,
    );
    if (!response.ok)
      throw new Error(`Unable to fetch ${code}: ${response.status}`);
    const source = Buffer.from(await response.arrayBuffer());
    await sharp(source)
      .resize(160, 160)
      .webp({ quality: 82 })
      .toFile(path.join(destination, `flag-${code}.svg.webp`));
  }),
);
