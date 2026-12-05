import { lireFiliere } from './filieres';

describe('lireFiliere', () => {
  it('sépare le programme et le code de la filière', () => {
    expect(lireFiliere('telecom-paris-dd:MITRO')).toEqual({
      programmeId: 'telecom-paris-dd',
      code: 'MITRO',
    });
  });

  it('garde un code qui contient des espaces', () => {
    expect(lireFiliere('imt-atlantique-dd:Computer science and networks').code).toBe(
      'Computer science and networks',
    );
  });

  it('sans « : », renvoie seulement le programme', () => {
    expect(lireFiliere('eurecom-dd-master')).toEqual({
      programmeId: 'eurecom-dd-master',
      code: '',
    });
  });
});
