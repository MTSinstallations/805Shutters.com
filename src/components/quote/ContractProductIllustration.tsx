import {CellularPleats} from './CellularPleats';
import {cellularScale} from '@/lib/quote/cellular-shape-artwork';
import {sketchMount,sketchSlat,sketchCell} from '@/lib/quote/sketch-fit';
import {BlindSlats} from './BlindSlats';
import { contractSketchProduct } from '@/lib/quote/contract-product-family';
import { CONTRACT_ART_ROOT, contractIllustration } from "@/lib/quote/contract-illustrations";
import { valanceArtwork, valanceIllustration, rollerTopTreatmentSelected, rollerValanceLayout } from "@/lib/quote/valance-illustrations";
import { temporaryShadeSelected } from "@/lib/quote/temporary-shades";
import styles from "./ContractProductIllustration.module.css";
import { specialtyShutterSketch } from "@/lib/quote/specialty-shutter-illustrations";
import { SpecialtyShutterSketch } from "./SpecialtyShutterSketch";
import { customerQuoteProductName, customerQuoteText } from '@/lib/crm/customer-quote-branding';
import type { ShutterIllustrationGeometry } from '@/lib/quote/shutter-illustration-geometry';
import { anatomyReferenceArtwork } from '@/lib/quote/anatomy-reference-artwork';
import { anatomyShutterStudy } from '@/lib/quote/anatomy-shutter-study';
import { anatomyShadeStudy, OPTION_ART_ROOT } from '@/lib/quote/anatomy-shade-study';
import { anatomyControlAnchor } from '@/lib/quote/anatomy-control-anchor';
import { shutterFrameProfile, type ShutterFrameProfile } from '@/lib/quote/shutter-frame-profiles';
import { ValanceDetail } from './ValanceDetail';
import { contractProductFamily, contractProductType, contractReferenceProduct } from '@/lib/quote/contract-product-family';
import { ShutterAssembly } from './ShutterAssembly';
import type { CSSProperties } from 'react';

export function ContractProductIllustration({ productType: savedProductType, options = [], frameProfile: selectedFrameProfile, valanceArtId, showTemporaryShade = true, illustrationGeometry, size = "compact" }: { productType: string; options?: readonly string[]; frameProfile?: ShutterFrameProfile | null; valanceArtId?: string | null; showTemporaryShade?: boolean; illustrationGeometry?: ShutterIllustrationGeometry; size?: "compact" | "anatomy" }) {
  const productType = contractSketchProduct(savedProductType, options);
  const frameProfile = selectedFrameProfile === undefined ? shutterFrameProfile(productType, options) : selectedFrameProfile;
  const displayProductType = customerQuoteProductName(productType);
  const pencilArt = contractIllustration(displayProductType, options);
  const rectangleStudy = anatomyShutterStudy(productType, options);
  const specialty = specialtyShutterSketch(productType, options) || (!pencilArt?.panels || rectangleStudy?.noFrame ? rectangleStudy : null);
  const shadeStudy = !specialty ? anatomyShadeStudy(productType, options) : null;
  // A configured shutter uses its selected pencil panels in one shared frame.
  // Category references are reserved for incomplete or conflicting selections.
  const art = specialty ? null : shadeStudy || pencilArt;
  const selectedValance = valanceArtwork(valanceArtId === undefined ? valanceIllustration(productType, options) : valanceArtId);
  const valance = selectedValance && (selectedValance.products as readonly string[]).includes(contractProductType(productType).toLowerCase()) ? selectedValance : null;
  const installedBlind = !!valance && !(valance.products as readonly string[]).includes('roller shades') && !!art && !art.referenceNote && !art.remote && !art.loopSide && !art.wandSide;
  const blindRight = installedBlind && (art!.mirror || art!.src.includes('wand-right'));
  const roller = !!art && /\/(roller-open-roll|roller-reverse)/.test(art.src);
  const integratedValance = roller && valance && (valance.products as readonly string[]).includes("roller shades") ? valance : null;
  const rollerProfile = valance && (valance.products as readonly string[]).includes('roller shades');
  const valanceLayout = rollerProfile ? rollerValanceLayout(valance!.id, options) : null;
  const valanceStyle = valanceLayout ? { '--valance-height': `${valanceLayout.height}%`, '--valance-top': `${valanceLayout.top}%` } as CSSProperties : undefined;
  const coveredRoller = roller && (!!integratedValance || rollerTopTreatmentSelected(options));
  const productSrc = coveredRoller && !integratedValance ? art!.src.replace("roller-open-roll", "roller") : art?.src;
  const opening = productSrc?.match(/(honeycomb|woven|roman)-tdbu\.webp$/)?.[1];
  const controlAnchor = anatomyControlAnchor(productType, options, art);
  const drop=art?.wandSide?illustrationGeometry?.wandDropFraction:art?.loopSide?illustrationGeometry?.chainDropFraction:undefined;
  const dropHeight=drop ? (drop*78)+'%' : undefined;
  const cell=sketchCell(productSrc??'',options);
  const hardwareSide = art?.wandSide ?? art?.loopSide;
  // Perspective changes with the stack. Keep the hardware on the ordered side.
  const vertical = art?.src.includes('/vertical');
  const lowEnd = art?.mirror !== (hardwareSide === 'left');
  const split = art?.src.endsWith('/vertical-split.webp');
  const hardwareStyle = hardwareSide && art ? {
    [hardwareSide]: art.bothWands ? '34%' : art.src.endsWith('/zebra.webp') ? (hardwareSide === 'left' ? '6%' : '12%') :
      art.src.includes('/drape-') ? '13%' : vertical ? (split ? (lowEnd ? '4.5%' : '6%') : (lowEnd ? '8%' : '9%')) : '9%',
    top: art.src.includes('/drape-') ? '20%' : vertical ? (lowEnd ? '24%' : '15%') : '12%',
    height: dropHeight ?? (vertical && lowEnd ? '61%' : undefined),
  } : undefined;
  const family=contractProductFamily(displayProductType);
  const slat=sketchSlat(displayProductType,options);
  const plate=installedBlind ? '/images/contract-illustrations/valances-installed-v1/'+valance!.id+'.webp' : productSrc;
  const mount=specialty?.code==="RECTANGLE" ? sketchMount(displayProductType,options) : art && !art.src.includes('cellular-v1/') && !art.src.includes('/guided') && !art.operationReference ? sketchMount(displayProductType,options) : undefined;
  const rise=cellularScale(pencilArt?.eyebrow,illustrationGeometry?.aspectRatio);
  const flip=installedBlind?blindRight:art?.mirror;
  const temporary = showTemporaryShade && temporaryShadeSelected(options);
  const referenceProduct = contractReferenceProduct(productType, options);
  const pencilReference = !specialty && !art ? anatomyReferenceArtwork(referenceProduct, options) : null;
  return (
    <div className={temporary ? styles.companions : undefined}>
    <figure className={`${styles.figure} ${size === "anatomy" ? styles.anatomy : ""}`} data-contract-illustration="c-v1" data-official-sketch-family={contractProductFamily(referenceProduct)}>
      {!specialty && !art ? <ValanceDetail id={valance?.id ?? null}><div className={styles.shadeStudy} style={valanceStyle} data-valance-body={valance ? true : undefined}>
        {pencilReference ? <><img src={pencilReference.src} alt={customerQuoteText(pencilReference.alt)} width={320} height={320} className={styles.product} data-family-reference="true" /><p className={styles.reference}>Official 805 category sketch · selected configuration is specified in the labels.</p></> : <p role="status" data-official-sketch-required="true">Official 805 sketch required for this product.</p>}
        {valance ? <img src={valance.src} alt={`${valance.label} — pencil illustration`} className={rollerProfile ? styles.rollerValance : styles.blindValance} data-valance-artwork={valance.id} /> : null}
      </div></ValanceDetail> : null}
      {specialty ? <>{mount ? <div data-sketch-mount={mount} className={styles.shadeStudy}>
        <img alt="" className={styles.opening} src="/images/contract-illustrations/controls-v1/window-opening.png"/>
        <div className={styles.treatment}><SpecialtyShutterSketch sketch={specialty} geometry={illustrationGeometry} frameProfile={frameProfile} /></div>
      </div> : <SpecialtyShutterSketch sketch={specialty} geometry={illustrationGeometry} frameProfile={frameProfile} />}<figcaption className={styles.reference}><strong>{specialty.label}</strong><span>{specialty.code === 'FRENCH_DOOR' ? '805 pencil product illustration · selected configuration is specified in the labels' : illustrationGeometry ? 'Proportioned to opening · shape reference' : 'Shape & control illustration · measurements pending'}</span>{specialty.curvedTilt === "rear" ? <span>Curved section: rear tilt rod</span> : null}{specialty.referenceNote ? <span>{specialty.referenceNote}</span> : null}</figcaption></> : null}
      {art ? <ValanceDetail id={valance?.id ?? null}><div data-sketch-mount={mount} data-open-both-ends={opening} data-valance-body={valance ? true : undefined} className={roller ? `${styles.rollerAssembly} ${integratedValance ? styles.joinedValance : ''}` : styles.shadeStudy} style={valanceStyle} data-shade-fold={shadeStudy?.fold} data-roller-top-treatment={roller ? coveredRoller ? "valance" : "open-roll" : undefined}>
        {(opening || mount) && <img className={styles.opening} src="/images/contract-illustrations/controls-v1/window-opening.png" alt="" />}
        <div className={styles.treatment}>
        {art.panels ? <ShutterAssembly src={art.src} alt={art.alt} panels={art.panels} railCount={art.railCount} layout={art.shutterLayout || ''} geometry={illustrationGeometry} frameProfile={frameProfile} /> : cell && plate ? <CellularPleats src={plate} alt={customerQuoteText(art.alt)} size={cell} /> : slat && plate ? <BlindSlats src={plate} alt={customerQuoteText(art.alt)} mirror={!!(installedBlind?blindRight:art.mirror)} slat={slat} mini={family==='mini'} wand={!installedBlind && controlAnchor?.kind==='wand'} /> : <img src={plate} data-anatomy-anchor={!installedBlind && !art.wandSide && controlAnchor?.kind === 'wand' ? 'wand' : undefined} alt={roller ? `${art.alt} · ${integratedValance ? integratedValance.label : coveredRoller ? "Valance / top cover" : "Open roll, no valance"}` : customerQuoteText(art.alt)} width={160} height={160} className={styles.product} data-eyebrow-rise={rise} style={rise ? { transform: 'scale('+(flip?-1:1)+','+rise+')' } : flip ? { transform: "scaleX(-1)" } : undefined} />}
        {installedBlind ? <><span data-anatomy-anchor="wand" className={styles.installedWand} style={{left: `${(blindRight ? 1-(valance!.manufacturer === 'lotus' ? .215 : .245) : valance!.manufacturer === 'lotus' ? .215 : .245)*100}%`}} /><span data-valance-artwork={valance!.id} className={styles.installedHead} /></> : null}
        {valance && !roller && !installedBlind ? <img src={valance.src} alt={`${valance.label} over the blind`} className={rollerProfile ? styles.rollerValance : styles.blindValance} data-valance-artwork={valance.id} /> : null}
        {integratedValance ? <img src={integratedValance.src} alt={`${integratedValance.label} over the roller shade`} width={160} height={60} className={styles.rollerValance} data-valance-artwork={integratedValance.id} /> : null}
        {art.bothWands && <img src="/images/contract-illustrations/controls-v1/wand.webp" data-control-side="right"
          data-anatomy-anchor="wand" alt="Wand · right" className={styles.controlPart} style={{right:'34%',top:'20%',height:dropHeight}} />}
        {art.wandSide || art.beaded ? <img
          src={'/images/contract-illustrations/controls-v1/' + (art.beaded ? 'beaded-chain' : art.motorWand ? 'motor-wand' : 'wand') + '.webp'}
          data-control-side={art.wandSide ?? art.loopSide} data-anatomy-anchor={art.beaded ? 'cord-loop' : 'wand'}
          alt={(art.beaded ? 'Beaded chain' : art.motorWand ? 'Motorized wand' : 'Wand') + ' · ' + (art.wandSide ?? art.loopSide)}
          className={styles.controlPart} data-drop-fraction={drop} style={hardwareStyle} /> : art.loopSide ? <svg viewBox="510 20 120 1335" data-drop-fraction={drop} preserveAspectRatio={drop?"none":undefined} style={drop?{height:dropHeight}:undefined} role="img" aria-label={`Continuous cord loop · ${art.loopSide}`} data-anatomy-anchor="cord-loop" data-control-side={art.loopSide} className={`${styles.shadeLoop} ${art.loopSide === 'left' ? styles.loopLeft : styles.loopRight}`}><image href={`${OPTION_ART_ROOT}/cord-loop.png`} width="1145" height="1374" /></svg> : null}
        {controlAnchor?.kind === 'pull-tab' ? <img src={`${OPTION_ART_ROOT}/cordless-pull-tab.png`} alt="Small cordless pull tab" data-anatomy-anchor="pull-tab" className={styles.pullTab} style={{left: `${controlAnchor.point[0]}%`, top: `${controlAnchor.point[1]}%`}} /> : null}
        </div>
      </div></ValanceDetail> : null}
      {integratedValance ? <figcaption className={styles.rollerLabel}>{integratedValance.label}</figcaption> : null}
      {art?.referenceNote ? <figcaption className={styles.reference}><strong>Product reference</strong><span>{art.referenceNote}</span></figcaption> : null}
      {art?.operationReference ? <figcaption className={styles.operation}>
        {art.panels ? <img src={art.operationReference.src} alt={art.operationReference.label} width={160} height={140} /> : null}
        <span>{art.operationReference.label}</span>
      </figcaption> : null}
      {size==='compact' && frameProfile && (specialty || art?.panels) && <img className={styles.compactFrame} data-frame-profile={frameProfile.id} src={frameProfile.src} alt={frameProfile.label+' · frame profile'} />}
      {art?.remote ? <img src={`${CONTRACT_ART_ROOT}/remote.webp`} alt="Motorized shade handheld control" data-anatomy-anchor="remote" width={62} height={62} className={styles.remote} /> : null}
    </figure>
    {temporary ? <figure className={styles.temporary} data-temporary-shade="included"><img src={`${CONTRACT_ART_ROOT}/temporary-shade.webp`} alt="Temporary pleated paper shade — pencil illustration" width={76} height={140} /><figcaption>Complementary temporary paper shade</figcaption></figure> : null}
    </div>
  );
}
