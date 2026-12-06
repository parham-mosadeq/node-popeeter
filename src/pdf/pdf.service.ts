import { Injectable, OnModuleDestroy } from "@nestjs/common";
import * as puppeteer from "puppeteer-core";
import * as fs from "fs";
import * as path from "path";

@Injectable()
export class PdfService implements OnModuleDestroy {
  private readonly templatesPath = path.join(
    __dirname,
    "..",
    "..",
    "templates",
  );
  private browserPromise?: Promise<puppeteer.Browser>;

  private getBrowser(): Promise<puppeteer.Browser> {
    return (this.browserPromise ??= puppeteer.launch({
      headless: false,
      executablePath: "/usr/bin/google-chrome",
      args: ["--no-sandbox", "--disable-setuid-sandbox"],
    }));
  }

  async onModuleDestroy(): Promise<void> {
    if (this.browserPromise) await (await this.browserPromise).close();
  }

  async generatePdf(
    isHeader = false,
    isFooter = false,
    paperSize: "A4" | "A5" = "A4",
  ): Promise<Buffer> {
    const browser = await this.getBrowser();
    const page = await browser.newPage();

    const content = fs.readFileSync(
      path.join(this.templatesPath, "content.html"),
      "utf-8",
    );
    const headerHtml = fs.readFileSync(
      path.join(this.templatesPath, "header.html"),
      "utf-8",
    );
    const footerHtml = fs.readFileSync(
      path.join(this.templatesPath, "footer.html"),
      "utf-8",
    );

    await page.setContent(content, { waitUntil: "networkidle0" });

    const isA5 = paperSize === "A5";
    const contentMargin = isA5 ? "10mm" : "15mm";
    const footerMargin = isA5 ? "27mm" : "34mm";
    const headerMargin = isA5 ? "28mm" : "39mm";
    let puppeteerHeader = "<span></span>";
    let puppeteerFooter = "<span></span>";

    if (isHeader || isFooter) {
      const headerPage = await browser.newPage();
      await headerPage.setViewport({ width: 630, height: 822 });
      await headerPage.setContent(headerHtml, { waitUntil: "networkidle0" });
      await headerPage.addStyleTag({
        content: "html, body { margin: 0 !important; padding: 0 !important; }",
      });

      if (!(await headerPage.$("header")))
        throw new Error("templates/header.html must contain a header element");

      if (isHeader) {
        const headerImage = Buffer.from(
          await headerPage.screenshot({
            clip: { x: 0, y: 0, width: 630, height: 110 },
          }),
        ).toString("base64");

        puppeteerHeader = `
          <div style="width: 100%; margin: 0; padding: 0;">
            <img
              src="data:image/png;base64,${headerImage}"
              style="display: block; width: 100%; height: auto;"
            />
          </div>
        `;
      }

      if (isFooter) {
        const footerImage = Buffer.from(
          await headerPage.screenshot({
            clip: { x: 0, y: 722, width: 630, height: 100 },
          }),
        ).toString("base64");

        puppeteerFooter = footerHtml.replace(
          "{{footerBackground}}",
          `data:image/png;base64,${footerImage}`,
        );
      }
    }

    const pdfBuffer = await page.pdf({
      format: paperSize,
      printBackground: true,
      displayHeaderFooter: isHeader || isFooter,
      headerTemplate: puppeteerHeader,
      footerTemplate: puppeteerFooter,
      margin: {
        top: isHeader ? headerMargin : contentMargin,
        bottom: isFooter ? footerMargin : contentMargin,
        right: contentMargin,
        left: contentMargin,
      },
    });

    return Buffer.from(pdfBuffer);
  }
}
