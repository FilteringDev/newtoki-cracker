/*!
 * @license MPL-2.0
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/.
 *
 * Contributors:
 *   - See Git history at https://github.com/FilteringDev/newtoki-cracker for detailed authorship information.
 */

type unsafeWindow = typeof window
// eslint-disable-next-line @typescript-eslint/naming-convention
declare const unsafeWindow: unsafeWindow

const Win = typeof unsafeWindow !== 'undefined' ? unsafeWindow : window
const UserscriptName = 'newtoki-cracker'

const OriginalMapSet = Win.Map.prototype.set
const OriginalFunctionToString = Function.prototype.toString
Win.Map.prototype.set = new Proxy(OriginalMapSet, {
  apply(Target: typeof OriginalMapSet, ThisArg: Map<unknown, unknown>, Args: [unknown, unknown]) {
    if (typeof Args[0] === 'number' && typeof Args[1] === 'function') {
      let FuncStr = Reflect.apply(OriginalFunctionToString, Args[1], [])
      const Keywords: RegExp[][] = [[/getBoundingClientRect\(\)/], [/\) *return *void */]]
      if (Keywords.filter(KeywordGroup => KeywordGroup.every(Keyword => Keyword.test(FuncStr))).length > 0) {
        return
      }
    }
    return Reflect.apply(Target, ThisArg, Args)
  }
})

const OriginalFetch = Win.fetch
Win.fetch = new Proxy(OriginalFetch, {
  apply(Target: typeof OriginalFetch, ThisArg: Window, Args: Parameters<typeof fetch>) {
    if (typeof Args[1] !== 'undefined' && Args[1] !== null && 'body' in Args[1] && Args[1].body && typeof Args[1].body === 'string'
      && /{ *("|')reason("|') *: *("|')[A-Za-z0-9_-]+("|') *,.+("|')adblock/.test(Args[1].body)
    ) {
      return new Promise(() => {})
    }
    return Reflect.apply(Target, ThisArg, Args)
  }
})

const ElementAttachShadow = Element.prototype.attachShadow
Element.prototype.attachShadow = new Proxy(ElementAttachShadow, {
  apply(Target: typeof ElementAttachShadow, ThisArg: Element, Args: [ShadowRootInit]) {
    if (ThisArg instanceof HTMLElement && Args[0].mode === 'closed' && ThisArg.outerHTML.length > 100
      && document.body.style.overflow === 'hidden' && document.documentElement.style.overflow === 'hidden') { 
      document.body.style.overflow = ''
      document.documentElement.style.overflow = ''
      throw new Error()
    }
    return Reflect.apply(Target, ThisArg, Args)
  }
})

const OriginalDocumentQuerySelectorAll = Document.prototype.querySelectorAll
Document.prototype.querySelectorAll = new Proxy(OriginalDocumentQuerySelectorAll, {
  apply(Target: typeof OriginalDocumentQuerySelectorAll, ThisArg: Document, Args: [string]) {
    if (Args[0].includes('[data-br="')) {
      return []
    }
    return Reflect.apply(Target, ThisArg, Args)
  }
})

// novel
document.addEventListener('DOMContentLoaded', () => {
  const CurrentAdvertContainerCount = [...document.querySelectorAll('[data-br] img')].length + 1
  const HTMLScriptElementHasTokenNonces = [...document.body.querySelectorAll('script')].filter(Script => {
    const InnerHTML = Script.innerHTML
    return InnerHTML.includes('challenge') && InnerHTML.includes('token') && InnerHTML.includes('slotNonces')
  })
  const Token = HTMLScriptElementHasTokenNonces[0]!.innerHTML.match(/(?<=, *{ *(\\)*('|")challenge(\\)*('|") *: *{ *(\\)*('|")token(\\)*('|") *: *(\\)*('|"))eyJ2[A-Za-z0-9._-]+/g)?.[0] ?? ''
  const SlotNonces = HTMLScriptElementHasTokenNonces[0]!.innerHTML.match(/(?<=, *(\\)*('|")slotNonces(\\)*('|") *: *)\[ *(\\)*('|")[a-zA-Z0-9-_]+(\\)*('|") *, *(\\)*('|")[a-zA-Z0-9-_]+(\\)*('|") *, *(\\)*('|")[a-zA-Z0-9-_]+(\\)*('|") *, *(\\)*('|")[a-zA-Z0-9-_]+(\\)*('|") *\]/g)?.[0] ?? ''
  console.debug(`[${UserscriptName}]`, 'Token:', Token , 'SlotNonces:', SlotNonces, 'CurrentAdvertContainerCount:', CurrentAdvertContainerCount)
  Reflect.apply(OriginalFetch, Win, [new URL(`https://${location.hostname}/api/ad/ack`), {
    body: JSON.stringify({
      challengeToken: Token,
      total: CurrentAdvertContainerCount,
      visible: CurrentAdvertContainerCount,
      path: location.pathname,
      slotNonces: JSON.parse(SlotNonces.replaceAll('\\', ''))
    }),
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    credentials: 'include',
    keepalive: true
  }])
})