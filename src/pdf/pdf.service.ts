import { Injectable } from '@nestjs/common';
import * as puppeteer from 'puppeteer-core';
import * as fs from 'fs';
import * as path from 'path';

@Injectable()
export class PdfService {
  private readonly templatesPath = path.join(__dirname, '..', '..', 'templates');

  async generatePdf(isHeader = false, isFooter = false): Promise<Buffer> {
    const browser = await puppeteer.launch({
      headless: true,
      executablePath: '/usr/bin/google-chrome',
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    });
    const page = await browser.newPage();

    const content = fs.readFileSync(path.join(this.templatesPath, 'content.html'), 'utf-8');
    const headerHtml = fs.readFileSync(path.join(this.templatesPath, 'header.html'), 'utf-8');
    const footerHtml = fs.readFileSync(path.join(this.templatesPath, 'footer.html'), 'utf-8');

    await page.setContent(content, { waitUntil: 'networkidle0' });

    const pdfBuffer = await page.pdf({
      format: 'A4',
      printBackground: true,
      displayHeaderFooter: isHeader || isFooter,
      headerTemplate: isHeader ? headerHtml : '',
      footerTemplate: isFooter ? footerHtml : '',
      margin: {
        top: isHeader ? '60px' : '20px',
        bottom: isFooter ? '60px' : '20px',
      },
    });

    await browser.close();
    return Buffer.from(pdfBuffer);
  }
}
