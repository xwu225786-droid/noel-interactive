"""Build a seamless 32-bar instrumental waltz for Noël. No external samples."""
import math
from pathlib import Path
import subprocess
import numpy as np
from imageio_ffmpeg import get_ffmpeg_exe

rate = 48000
beat = .5
length = 32 * 3 * beat
n = int(rate * length)
rng = np.random.default_rng(2412)
tau = math.tau
mix = np.zeros((2, n))

def clamp(x):
    return np.clip(x, 0, 1)

def note(start, midi, velocity, duration, pan=0, voice='box'):
    # Wrap tails and the pickup into the previous bar. The first downbeat
    # comes 2.5 seconds after play, with the impact of the wand.
    offset = round((2.5 + start * beat) * rate) % n
    f = 440 * 2 ** ((midi - 69) / 12)
    d = duration * beat
    tail = {'strings':.68, 'box':1.8, 'pluck':.35, 'jingle':.16}[voice]
    x = np.arange(round((d + tail)*rate)) / rate
    a = tau * f * x
    if voice == 'strings':
        y = 0
        for j,detune in enumerate([-.0027,.0024]):
            p = a*(1+detune)+rng.uniform(0,tau)+.11*np.sin(tau*(4.4+.4*j)*x)
            y += np.sin(p)+.31*np.sin(2*p)+.13*np.sin(3*p)+.064*np.sin(4*p)
        y *= np.sin(clamp(x/.32)*tau/4)**2 * clamp((d+tail-x)/.86)**1.6 * .5
    elif voice == 'box':
        # Soft felt attack and lightly detuned celesta tines.
        y = (np.sin(a)+.36*np.sin(a*1.0017)+.3*np.sin(2.003*a)*np.exp(-5*x)
             +.16*np.sin(3.988*a)*np.exp(-9*x)+.066*np.sin(6.18*a)*np.exp(-17*x))
        y *= clamp(x/.005)*np.exp(-x/(.38+.14*d))*clamp((d+tail-x)/.35)
    elif voice == 'pluck':
        p = a+.25*(1-np.exp(-35*x))
        y = np.sin(p)+(.47*np.sin(2*p)+.24*np.sin(3*p)+.08*np.sin(4*p))*np.exp(-6*x)
        y *= clamp(x/.009)*np.exp(-x/(.13+.26*d))*clamp((d+tail-x)/.15)
    else:
        y = sum(np.sin(a*r+rng.uniform(0,tau)) for r in [1,1.035,1.46,1.62,2.52,2.74,3.15])
        y *= clamp(x/.002)*np.exp(-x*23)*clamp((d+tail-x)/.05)
    for ch, gain in enumerate([math.sqrt(1-pan),math.sqrt(1+pan)]):
        samples = y * velocity * gain
        count = min(n-offset,len(samples))
        mix[ch,offset:offset+count] += samples[:count]
        if count<len(samples):
            mix[ch,:len(samples)-count] += samples[count:]

# Traditional "We Wish You a Merry Christmas", G major, with a quieter
# answering verse and a second pass in a higher music-box register.
chords = {
    'G':(43,55,59,62,69), 'C':(48,55,60,64,71), 'A':(45,55,61,64,69),
    'D':(38,54,57,60,64), 'B':(47,57,63,66,71), 'Em':(40,55,59,64,67),
    'Am':(45,55,60,64,69), 'Bm':(47,54,59,62,69), 'D6':(42,57,62,66,71),
    'G6':(47,55,62,64,67), 'Ds':(38,55,57,62,64)
}
bars = [
 ('G',  [67,67,69,67,66]), ('C', [64,64,64]), ('A',[69,69,71,69,67]), ('D6',[66,62,62]),
 ('B',[71,71,72,71,69]), ('Em',[67,64,62,62]), ('Am',[64,69,66]), ('G',[67,62]),
 ('G',[67,67,67]), ('D6',[66,66]), ('Em',[67,66,64]), ('D6',[62,69]),
 ('G6',[71,69,67]), ('C',[74,62,62,62]), ('D',[64,69,66]), ('G',[67,62])
]
for i in range(32):
    bar=i%16
    harmony,line=bars[bar]
    b=i*3
    root,*tones=chords[harmony]
    strength = (.84 if 8<=bar<=11 else 1)*(.97+.04*math.sin(i*2))
    if i>=16:strength*=1.04
    for j,key in enumerate(tones[:3]):
        note(b+j*.026,key,.033*strength,2.78,[-.45,.42,-.16][j],'strings')
    note(b,root,.095,1.38,0,'pluck')
    note(b+1.99,root+7 if harmony not in ['D6','G6'] else root+3,.039,.76,.06,'pluck')
    for j in [1,2]:
        for k,key in enumerate(tones[:3]):
            note(b+j+.016*k,key,.033*(1 if j==1 else .83),.48,-.32+.22*k,'pluck')
    for j in range(3):
        if i%8!=7 or j<2:
            tick=b+j+.011
            for dt in [0,.054,.096]:
                note(tick+dt,99+rng.uniform(-3,5),.004*(1 if j==0 else .69),.14,.52*(-1)**i,'jingle')
    lengths={2:[2,1],3:[1,1,1],4:[1,1,.5,.5],5:[1,.5,.5,.5,.5]}[len(line)]
    if bar==15:
        # Leave space to breathe before the pickup.
        line=[67,62]
    at=b
    for j,(key,dur) in enumerate(zip(line,lengths)):
        pickup=bar in [7,15] and j==1
        amp=.087*strength*(1 if not j or pickup else .83)*rng.uniform(.96,1.04)
        onset=at+(0 if j==0 else rng.uniform(-.009,.011))
        note(onset,key,amp*(.79 if i>=16 else 1),dur,.11)
        note(onset+.025,key+12,amp*(.53 if i>=16 else .24),dur*.9,-.26)
        if i>=16 and (dur>=1 or j==0):
            note(onset+.017,key-12,.026,dur,.32,'pluck')
        at+=dur
    if bar in [1,3,7,9,11,15] or i>=16 and i%2==0:
        for j in range(3):
            note(b+.51+j,tones[(j+1)%3]+12,.024 if i<16 else .032,.53,.54)
    if bar in [6,14]:
        for k,key in enumerate(chords['D'][1:4]):
            note(b+2+k*.022,key+12,.026,.68,-.4)
# Circular convolution preserves room ambience across the loop boundary.
for ch in range(2):
    impulse=rng.normal(size=rate*2)
    irt=np.arange(len(impulse))/rate
    impulse*=np.exp(-irt*3.45)*clamp((irt-.024)/.018)
    impulse=np.convolve(impulse,np.hanning(11),mode='same')
    impulse*=.21/np.linalg.norm(impulse)
    wet=np.fft.irfft(np.fft.rfft(mix[ch])*np.fft.rfft(impulse,n))
    mix[ch]+=wet
mix=np.tanh(mix*(.78/np.max(np.abs(mix))))
# A very short fade prevents a discontinuity on players without gapless MP3.
mix[:,:480]*=np.linspace(0,1,480)
mix[:,-480:]*=np.linspace(1,0,480)
dest=Path(__file__).with_name('assets')/'soundtrack.mp3'
subprocess.run([get_ffmpeg_exe(),'-loglevel','error','-y','-f','f32le','-ar',str(rate),'-ac','2','-i','-','-c:a','libmp3lame','-b:a','192k','-write_xing','1',str(dest)],input=mix.T.astype('<f4').tobytes(),check=True)
print('loop',length,'s, peak',np.max(np.abs(mix)),'rms',np.mean(mix**2)**.5)
