from mesin import *
V='vsco/'; C='vcsl/'
def alatnya():
    A={}
    A['biola']=Alat(V+'Strings/Violin Section/susVib/*.wav')
    A['biolaSpic']=Alat(V+'Strings/Violin Section/Spic/*.wav')
    A['biolaTrem']=Alat(V+'Strings/Violin Section/Trem/*.wav')
    A['viola']=Alat(V+'Strings/Viola Section/susvib/*.wav')
    A['violaSpic']=Alat(V+'Strings/Viola Section/spic/*.wav')
    A['selo']=Alat(V+'Strings/Cello Section/susvib/*.wav')
    A['seloSpic']=Alat(V+'Strings/Cello Section/spic/*.wav')
    A['bas']=Alat(V+'Strings/Solo Contrabass/SusVib/*.wav')
    A['basSpic']=Alat(V+'Strings/Solo Contrabass/Spic/*.wav',geser=1)
    A['solo']=Alat(V+'Strings/Solo Violin/Arco Vib/*.wav',lapis=r'$^')
    A['harpa']=Alat(V+'Strings/Harp/*.wav',lapis=r'$^')
    A['horn']=Alat(V+'Brass/F Horn/sus/*.wav')
    A['trombon']=Alat(V+'Brass/Tenor Trombone/sus/*.wav')
    A['trombonStac']=Alat(V+'Brass/Tenor Trombone/stac/*.wav')
    A['tuba']=Alat(V+'Brass/Tuba/sus/*.wav')
    A['flut']=Alat(V+'Woodwinds/Flute/susvib/*.wav')
    A['sitar']=Alat(C+'Chordophones/Composite Chordophones/Strumstick/**/*Finger*.wav')
    A['petik']=Alat(C+'Chordophones/Zithers/Psaltery, Bowed and Plucked/**/*Pluck*.wav')
    A['rekorder']=Alat(C+'Aerophones/Edge-blown Aerophones/Baroque Tenor Recorder/**/*Sus*.wav',buang='_rel')
    A['okarina']=Alat(C+'Aerophones/Edge-blown Aerophones/Ocarina, Typical/**/*Sus*.wav',buang='_rel')
    return A
if __name__=='__main__':
    for k,a in alatnya().items():
        dev=[round(100*(v[1]-n)) for n,L in a.peta.items() for vs in L.values() for v in vs]
        print(k,'oktaf',a.oktaf,'nada',min(a.peta),max(a.peta),len(a.peta),'lapis',max(len(x) for x in a.peta.values()),'sen',int(np.median(dev)),'maks',max(map(abs,dev)), 'detik',round(np.median([len(baca(v[0])[1])/baca(v[0])[0] for L in a.peta.values() for vs in L.values() for v in vs]),1))
