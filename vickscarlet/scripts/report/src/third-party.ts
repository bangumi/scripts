import { loadScript } from '@b38dev/dom'

declare global {
    function html2canvas(element: Node, options: any): Promise<HTMLCanvasElement>
}

export async function element2Canvas(element: Element) {
    await loadScript('https://html2canvas.hertzen.com/dist/html2canvas.min.js')
    const sources = new Set(
        Array.from(
            element.querySelectorAll('img'),
            (image) => image.currentSrc || image.src,
        ).filter((src) => src.startsWith('http:') || src.startsWith('https:')),
    )
    await Promise.all(
        Array.from(
            sources,
            (src) =>
                new Promise<void>((resolve, reject) => {
                    const image = new Image()
                    image.crossOrigin = 'anonymous'
                    image.onload = () => resolve()
                    image.onerror = () => reject(new Error(`无法跨域加载图片: ${src}`))
                    image.src = src
                }),
        ),
    )
    return html2canvas(element, {
        allowTaint: false,
        useCORS: true,
        logging: false,
        backgroundColor: '#1c1c1c',
    })
}
