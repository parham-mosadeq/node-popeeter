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
    const contentMargin = isA5 ? "0mm" : "0mm";
    const footerMargin = isA5 ? "0mm" : "0mm";
    const letterheadTopMargin = "0mm";
    const letterheadBottomMargin = "0mm";

    if (isHeader) {
      const headerPage = await browser.newPage();
      await headerPage.setViewport({ width: 630, height: 822 });
      await headerPage.setContent(headerHtml, { waitUntil: "networkidle0" });
      await headerPage.addStyleTag({
        content: "html, body { margin: 0 !important; padding: 0 !important; }",
      });

      const headerElement = await headerPage.$("header");
      if (!headerElement)
        throw new Error("templates/header.html must contain a header element");

      const headerImage = Buffer.from(
        await headerElement.screenshot(),
      ).toString("base64");
      await page.evaluate((image) => {
        const letterhead = document.createElement("img");
        letterhead.src = `data:image/png;base64,${image}`;
        letterhead.style.cssText = `
          position: fixed;
          inset: 0;
          width: 100vw;
          height: 100vh;
          object-fit: fill;
          z-index: -1;
          print-color-adjust: exact;
          -webkit-print-color-adjust: exact;
        `;
        document.body.prepend(letterhead);
      }, headerImage);
    }

    const pdfBuffer = await page.pdf({
      format: paperSize,
      printBackground: true,
      displayHeaderFooter: isFooter,
      headerTemplate: "<span></span>",
      footerTemplate: isFooter ? footerHtml : "<span></span>",
      margin: {
        top: isHeader ? letterheadTopMargin : contentMargin,
        bottom: isHeader
          ? letterheadBottomMargin
          : isFooter
            ? footerMargin
            : contentMargin,
        right: contentMargin,
        left: contentMargin,
      },
    });

    return Buffer.from(pdfBuffer);
  }
}
