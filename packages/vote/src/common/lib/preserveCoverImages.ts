/** html2canvas supports background sizing, but ignores object-fit on images. */
export function preserveCoverImages(element: HTMLElement) {
  for (const image of Array.from(element.querySelectorAll<HTMLImageElement>('img.object-cover, img.object-contain'))) {
    const background = image.ownerDocument.createElement('div')
    for (const attribute of Array.from(image.attributes)) {
      if (attribute.name.startsWith('data-v-')) background.setAttribute(attribute.name, attribute.value)
    }
    background.className = image.className
    background.style.cssText = image.style.cssText
    background.style.backgroundImage = `url(${JSON.stringify(image.currentSrc || image.src)})`
    background.style.backgroundSize = image.classList.contains('object-contain') ? 'contain' : 'cover'
    background.style.backgroundPosition = 'center'
    background.style.backgroundRepeat = 'no-repeat'
    if (image.alt) {
      background.setAttribute('role', 'img')
      background.setAttribute('aria-label', image.alt)
    }
    image.replaceWith(background)
  }
}
