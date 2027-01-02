# Jana bacaan berterusan (qiam, zikir rukuk dan sujud, tahiyat) dengan suara Piper, untuk pengelas jenis bacaan. python3 bacaan_jana.py <bahagian> <jumlah bahagian>
# Suara yang sama membaca ketiga-tiga jenis, supaya pengelas belajar sebutan dan bukan warna suara.
import json,glob,random,sys,os,numpy as np,onnxruntime as ort,librosa
bh,jm=int(sys.argv[1]),int(sys.argv[2])
I={'tahiyat':['ʌttʌhijjˈɑːtul mˈʊbɑːɹʌkˌɑːtu sˌʌlʌwˈɑːtu tˈaɪjɪbˌɑːtu lɪllˈɑː','ʌssʌlˈɑːmu ʌlˈaɪkʌ ˈaɪjuhʌn nˈʌbijuː wʌ ɹˈʌhmʌtˌulɑːhi wˌʌbʌɹʌkˈɑːtuh','ʌssʌlˈɑːmu ʌlˈaɪnɑː wʌ ʌlˈɑː ɪbˈɑːdɪlɑːhɪs sˈɑːlɪhiːn','ˈʌʃhʌdu ˈʌllɑː ɪlˈɑːhʌ ɪllˈʌlɑː','wʌ ˈʌʃhʌdu ˈʌnnʌ mˈuhʌmmʌdʌɹ ɹˈʌsuːlˈʊlɑː','ʌlˈɑːhummʌ sˈɑːlli ʌlˈɑː mˈuhʌmmʌd wʌ ʌlˈɑː ˈɑːli mˈuhʌmmʌd','kʌmˈɑː sˈʌllaɪtʌ ʌlˈɑː ɪbɹˈɑːhiːm wʌ ʌlˈɑː ˈɑːli ɪbɹˈɑːhiːm','wʌ bˈɑːɹɪk ʌlˈɑː mˈuhʌmmʌd wʌ ʌlˈɑː ˈɑːli mˈuhʌmmʌd','kʌmˈɑː bˈɑːɹʌktʌ ʌlˈɑː ɪbɹˈɑːhiːm','fˈɪl ˈɑːlʌmiːnʌ ɪnnˈʌkʌ hˈʌmiːdʊm mˈʌdʒiːd'],
 'qiam':['bˈɪsmɪlˌɑː ɪɹɹˈɑːhmɑːn ɪɹɹˈɑːhiːm','ʌlhˈʌmdu lˈɪllɑːhi ɹˈʌbbɪl ˈɑːlʌmiːn','ɑːɹɹˈɑːhmɑːn ɪɹɹˈɑːhiːm','mˈɑːlɪki jˈaʊmɪddˌiːn','iːjˈɑːkʌ nˈʌʔbʊdu wʌ iːjˈɑːkʌ nˈʌstʌiːn','ɪhdˈɪnʌs sɪɹˈɑːtʌl mˈʊstʌkiːm','sɪɹˈɑːtʌl lˈʌðiːnʌ ʌnˈʌmtʌ ʌlˈaɪhɪm','ɡˈeɪɹɪl mˈʌɡduːbi ʌlˈaɪhɪm wʌlʌd dˈɑːliːn','ˈɑːmiːːn','kˈʊl hˈuːwʌlˌɑːhu ˈɑːhʌd','ʌlˈɑːhus sˈɑːmʌd','lˈʌm jˈʌlɪd wʌlˈʌm jˈuːlʌd','wʌlˈʌm jˈʌkun lˈʌhuː kˈʊfuwʌn ˈʌhʌd'],
 'zikir':['sˈʊbhɑːnʌ ɹˈʌbbijʌl ˈʌðiːmi wˌʌbihˈʌmdɪh','sˈʊbhɑːnʌ ɹˈʌbbijʌl ˈʌðiːmi wˌʌbihˈʌmdɪh','sˈʊbhɑːnʌ ɹˈʌbbijʌl ˈʌʔlɑː wˌʌbihˈʌmdɪh','sˈʊbhɑːnʌ ɹˈʌbbijʌl ˈʌʔlɑː wˌʌbihˈʌmdɪh','ɹˈʌbbɪɡfˌɪɹliː wˈʌɹhʌmniː wˈʌdʒbʊɹniː wˈʌɹfʌʔniː','wˈʌɹzʊkniː wˈʌhdɪniː wˈʌʔɑːfɪniː wˈʌʔfuːʌnniː']}
U={'tahiyat':['atːahijˈjaːtul mubaːraˈkaːtus salaˈwaːtut tajːiˈbaːtu lilˈlaːh','asːaˈlaːmu ʕaˈlajka ajːuhan naˈbijːu waraħmatulˈlaːhi wabaraˈkaːtuh','asːaˈlaːmu ʕaˈlajnaː waʕalaː ʕiˈbaːdilːaːhis saːliˈħiːn','ˈaʃhadu alːaː iˈlaːha ˈilːalːaːh','waˈaʃhadu anːa muˈhamːadar raˈsuːlulˈlaːh','alˈlaːhumːa ˈsalːi ʕalaː muˈhamːad waʕalaː ˈaːli muˈhamːad','kamaː salˈlajta ʕalaː ibˈraːhiːm waʕalaː ˈaːli ibˈraːhiːm','waˈbaːrik ʕalaː muˈhamːad waʕalaː ˈaːli muˈhamːad','kamaː baːˈrakta ʕalaː ibˈraːhiːm waʕalaː ˈaːli ibˈraːhiːm','fil ʕaːlaˈmiːna inˈnaka haˈmiːdum maˈdʒiːd'],
 'qiam':['bismilˈlaːhi rːahˈmaːni rːaˈhiːm','alˈhamdu lilˈlaːhi rabːil ʕaːlaˈmiːn','arːahˈmaːni rːaˈhiːm','ˈmaːliki jawmidˈdiːn','iˈjːaːka ˈnaʕbudu wa iˈjːaːka nastaˈʕiːn','ihˈdina sːiˈraːtal mustaˈqiːm','siˈraːtal laˈðiːna anˈʕamta ʕaˈlajhim','ˈɡajril maɡˈduːbi ʕaˈlajhim walad ˈdaːliːn','ʔaːˈmiːːn','qul huwalˈlaːhu ˈahad','alˈlaːhu sˈsamad','lam ˈjalid walam ˈjuːlad','walam ˈjakun lahuː ˈkufuwan ˈahad'],
 'zikir':['subˈhaːna rabːijal ʕaˈðiːmi wabiˈhamdih','subˈhaːna rabːijal ʕaˈðiːmi wabiˈhamdih','subˈhaːna rabːijal ˈaʕlaː wabiˈhamdih','subˈhaːna rabːijal ˈaʕlaː wabiˈhamdih','rabːiɡˈfirliː warˈhamniː wadʒˈburniː warˈfaʕniː','warˈzuqniː wahˈdiniː waˈʕaːfiniː waʕˈfuʕanniː']}
F=sorted(glob.glob('suara-piper/*.onnx'));kerja=[]
for f in F:kerja+=[(f,s) for s in range(160 if 'libri' in f else 11)]
random.Random(5).shuffle(kerja);kerja=sorted(kerja[bh::jm]);random.seed(900+bh);np.random.seed(900+bh);A=[];M=[];m=0;kini=None
for j,(f,_) in enumerate(kerja):
    n=f[12:-5]
    if n!=kini:c=json.load(open(f[:-5]+'.json'));o=ort.SessionOptions();o.intra_op_num_threads=1;S=ort.InferenceSession(f,o,providers=['CPUExecutionProvider']);kini=n
    sid=random.randrange(c['num_speakers']) if c['num_speakers']>1 else 0;P=I if n=='libri' else U;mp=c['phoneme_id_map'];laju=random.choice([.7,.85,1,1.2,1.45])
    for jenis in P:
        L=P[jenis];a=random.randrange(len(L));Y=[];tot=0
        for q in range(len(L)):
            i=[*mp['^'],0]
            for ch in L[(a+q)%len(L)]:
                if ch in mp:i+=[*mp[ch],0]
            i+=mp['$'];x={'input':np.array([i],'int64'),'input_lengths':np.array([len(i)],'int64'),'scales':np.array([random.uniform(.4,.8),laju,random.uniform(.5,.9)],'float32')}
            if c['num_speakers']>1:x['sid']=np.array([sid],'int64')
            y=librosa.resample(S.run(None,x)[0].squeeze(),orig_sr=c['audio']['sample_rate'],target_sr=16000,res_type='soxr_lq');Y+=[y/(abs(y).max()+1e-6)*.8,np.zeros(random.randrange(800,9000),'f4')];tot+=len(y)
            if tot>11*16000:break
        y=np.concatenate(Y);A.append((y*32767).astype('int16'));M.append((n,jenis,sid,a,m,len(y)));m+=len(y)
    if j%20==0:print(j,len(kerja),flush=True)
os.makedirs('bacaan',exist_ok=True);np.save(f'bacaan/{bh}.npy',np.concatenate(A));json.dump(M,open(f'bacaan/{bh}.json','w'));print('siap',m/960000,'minit')
