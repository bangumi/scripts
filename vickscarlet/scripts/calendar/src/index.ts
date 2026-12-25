// import { addStyle, observeChildren } from '@common/dom'
import { dom } from '@b38dev/dom'
// import css from './index.css?inline'
;(() => {
    console.debug('bangumi calendar')
    // addStyle(css)

    const btn = dom.create('a', { title: '时间表模式', href: 'javascript:void(0)' }, [
        'span',
        '平铺',
    ])
    document.querySelector('#prgManagerMode')?.append(dom.create('li', btn))
    const panel = dom.create('div')
    document.querySelector('#prgManagerMain')?.append(panel)
    btn.addEventListener('click', () => {
        // panel.style
    })
})()
