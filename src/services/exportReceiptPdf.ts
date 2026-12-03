import html2canvas from 'html2canvas'
import { jsPDF } from 'jspdf'

/** Captura el comprobante en pantalla y lo descarga como PDF (jsPDF + html2canvas). */
export async function exportReceiptPdf(ticketElement: HTMLElement, fileBaseName: string) {
  const canvas = await html2canvas(ticketElement, {
    scale: 2,
    backgroundColor: '#ffffff',
    useCORS: true,
  })

  const imgData = canvas.toDataURL('image/png')
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })

  const pageWidth = pdf.internal.pageSize.getWidth()
  const margin = 15
  const contentWidth = pageWidth - margin * 2
  const contentHeight = (canvas.height * contentWidth) / canvas.width

  pdf.addImage(imgData, 'PNG', margin, margin, contentWidth, contentHeight)
  pdf.save(`${fileBaseName}.pdf`)
}
