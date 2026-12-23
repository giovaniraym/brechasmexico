// Las tecnologías que se cuentan en /cve/. La lista y las reglas vienen de brechas.es.

export interface Tecnologia {
  id: string;
  nombre: string;
  /** Se compara con “marca producto”, en minúsculas y con espacios. */
  patron: RegExp;
  /** Quienes solo numeran fallas de esta tecnología. */
  origen?: string[];
}

/** Cada una lleva su logo en logos.ts. Si cambias una, corre `npm run cve`. */
export const TECNOLOGIAS: Tecnologia[] = [
  { id: 'microsoft', nombre: 'Microsoft', patron: /^microsoft / },
  { id: 'chrome', nombre: 'Chrome', patron: /^google (chrome|chromium)/ },
  { id: 'android', nombre: 'Android', patron: /^google (android|pixel)|^android / },
  { id: 'apple', nombre: 'Apple', patron: /^apple / },
  { id: 'linux', nombre: 'Linux', patron: /^linux / },
  {
    id: 'wordpress',
    nombre: 'WordPress',
    patron: /^wordpress /,
    origen: ['audit@patchstack.com', 'security@wordfence.com', 'contact@wpscan.com'],
  },
  { id: 'firefox', nombre: 'Firefox', patron: /^mozilla firefox/ },
  { id: 'adobe', nombre: 'Adobe', patron: /^adobe / },
  { id: 'cisco', nombre: 'Cisco', patron: /^cisco / },
  { id: 'fortinet', nombre: 'Fortinet', patron: /^fortinet / },
  { id: 'oracle', nombre: 'Oracle', patron: /^oracle / },
  { id: 'apache', nombre: 'Apache', patron: /^apache / },
  { id: 'gitlab', nombre: 'GitLab', patron: /^gitlab / },
  { id: 'vmware', nombre: 'VMware', patron: /^(vmware|broadcom vmware) / },
  { id: 'sap', nombre: 'SAP', patron: /^sap / },
  { id: 'drupal', nombre: 'Drupal', patron: /^drupal / },
];
