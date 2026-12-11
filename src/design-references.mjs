// These are editorial directions for the fictional demo brands. Other projects opt in explicitly.
const pilotReferences = {
  rail: {
    title: 'Boarding at a glance',
    principle: 'A traveler should be able to trace Zürich, departure time, and Milan on one axis. Put coach and seat together where the eye goes next. Reserve signal red for a single point of orientation.',
    source: 'https://dribbble.com/shots/26965851-Train-Ticket-Boarding-Pass-Mobile-UI',
    directions: [
      'Compose a departure board with departure time as the largest figure.',
      'Explore the long horizontal proportion of a printed ticket. Reflow it into a vertical route on mobile.',
      'Treat the station names as a typographic pair, with the seat and coach as a compact ticket stub.'
    ]
  },
  record: {
    title: 'Sleeve and playback',
    principle: 'The vermilion sleeve supplies the graphic identity. Pair the track with its artist and let the two times describe playback. Keep Resume within reach of those times.',
    asset: 'phase-shift.webp', description: 'the supplied square vermilion, black and paper geometric record sleeve',
    directions: [
      'Try a sleeve-led composition with a compact caption and transport beneath its edge.',
      'Treat the track and artist like a label printed beside the sleeve. Group the transport with the times.',
      'Give the artwork one uninterrupted field. Place the playback strip along its edge, keeping all text readable.'
    ]
  },
  shop: {
    title: 'Material and silhouette',
    principle: 'The oak grain, seat cutout and three legs identify the product. Frame them together. Use the relationship between the product name, price and purchase action to make the decision easy to scan.',
    source: 'https://lovable.dev/templates/websites/ecommerce/maison-artisan-home-lifestyle-store-template',
    related: 'https://assets.awwwards.com/awards/gallery/2020/09/live-presentation-jonas-bruno.pdf#page=10',
    asset: 'loop-stool.webp', description: 'the supplied square studio photograph of the oak Loop stool on a warm seamless background',
    directions: [
      'Lead with the complete stool silhouette, then a short catalogue caption.',
      'Explore an asymmetric catalogue spread. Balance the photograph against a closely grouped purchase decision.',
      'Give the stool a generous uninterrupted field and anchor its label, price and action along one edge.'
    ]
  },
  eclipse: {
    title: 'Field observation',
    principle: 'Tie Reykjavík, the date and the local time to the observation. The December 11 astronomy review rejected the centered stack of moon, giant title and a detached reminder. Explore a different spatial relationship. Draw the corona with a crisp dark limb and a restrained luminous rim.',
    directions: [
      'Try an observation sheet. Crop the corona at one outer edge and align place, time and reminder on a shared axis.',
      'Try a panoramic sky above a compact observation log. Keep the rim in the sky and put the reminder next to the event time.',
      'Anchor a clock-like time reading to a small off-center eclipse. Let the date and place form its caption.'
    ]
  }
};

export function pilotReference(task, scope = 'demo') {
  if (scope !== 'demo' || !Object.hasOwn(pilotReferences, task)) return null;
  return { ...pilotReferences[task], brand: task, scope, approved: true, imageFile: task + '-study.webp' };
}

export function suppliedImageHTML(html, task, recipe, media) {
  const name = recipe >= 4 && pilotReference(task)?.asset;
  if (!name || !/^data:image\/webp;base64,[a-z0-9+/]+=*$/i.test(media?.[name] ?? '')) return html;
  // Resolve only the named, bundled product image. Keep the model's markup, attributes and crop.
  return html.replace(/(<img\b[^>]*?\s)src\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi,
    (match, prefix, double, single, bare) => [name, './' + name].includes(double ?? single ?? bare)
      ? prefix + 'src="' + media[name] + '"' : match);
}

export async function loadPilotMedia(read) {
  const names = Object.keys(pilotReferences).flatMap(task => {
    const { imageFile, asset } = pilotReference(task);
    return asset ? [imageFile, asset] : [imageFile];
  });
  const entries = await Promise.all(names.map(async name => [name, await read(name)]));
  return Object.fromEntries(entries);
}

export function scopedPilotReferences(task, project, media) {
  const reference = pilotReference(task, project);
  return reference ? [{ ...reference, image: media?.[reference.imageFile] }] : [];
}

export function generationImageFiles(task, variant) {
  const reference = pilotReference(task);
  if (!reference) return [];
  return [reference.asset, variant ? reference.imageFile : null].filter(Boolean);
}
