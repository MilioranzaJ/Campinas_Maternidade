"""Calcula todos os números usados na apresentação.

Uso:  python extracao/02_analise.py   (depois de 01_carregar.py)
Gera: resultados/P.json (indicadores) e os JSON que alimentam as visualizações:
      coracoes.json (100 corações por grupo, mês de início do pré-natal),
      bebes.json, cem.json, arcos.json.

Índice do que é calculado (chaves de P.json):
  inad, ini1          % pré-natal inadequado (Kotelchuck) e início no 1º tri, por raça/cor
  esc_tab, age_tab    inadequação por raça x escolaridade e raça x idade
  exc_*               excesso de inadequação (padronização indireta; referência: mães brancas)
  semanas, gest       semanas de pré-natal "a menos" das mães pretas e pardas
  tarde, tarde_negras % que começou no 4º mês ou depois (pretas+pardas juntas em tarde_negras)
  or                  razões de chances (regressão logística), com controles progressivos
  nat_*, D_preta      hospitais: natureza jurídica e índice de dissimilaridade
  miss_*, pai, sem_pais  dados faltantes (o que não foi registrado também é dado)
  pai_ano             % com idade do pai preenchida por ano (gráfico 'o trabalho deixa rastro')
  cor, cor_negras     corações em 100 sem consulta no 1º tri: 4º mês ou depois + nenhuma consulta
                      (Branca 8, Preta 13, pretas+pardas 11); cor_pct, cor_N: % e nº de mães
  exc_idade           soma Preta+Parda do excesso (3º valor) = 1.518 pontos vermelhos; inad_neg = 6.193 pontos
  desf, or_desf, bebes   desfechos do bebê por início do pré-natal (gestação única)
"""
import pandas as pd, numpy as np, json, math
import statsmodels.formula.api as smf
from statsmodels.stats.proportion import proportion_confint
from pathlib import Path
pd.set_option('display.width',220); pd.set_option('display.max_columns',30)
RAIZ=Path(__file__).resolve().parents[1]; OUT=RAIZ/'resultados'; OUT.mkdir(exist_ok=True)
d=pd.read_pickle(RAIZ/'dados'/'base.pkl')   # gerado por 01_carregar.py
nj=d.hosp_natureza_juridica_cod
d['nat']=np.select([nj.between(1000,1999),nj.between(2000,2999),nj.between(3000,3999)],['Pública','Privada','Filantrópica'],default='Sem informação')
d['civil']=d.estado_civil_mae.map({'Casada':'cu','União estável':'cu','Solteira':'s','Separada judicialmente/divorciada':'o','Viúva':'o'})
d['hosp']=d.codigo_estabelecimento.fillna(-1).astype('int64').astype(str)
R=['Branca','Parda','Preta']; P={}
P['N']=len(d); P['N_raca']=d.raca_cor_mae.fillna('NA').value_counts().to_dict()
def rt(c): return (100*d.groupby('raca_cor_mae')[c].mean()).round(1).to_dict()
P['inad']=rt('inad'); P['ini1']=rt('inicio_1o_trimestre')
x=d[d.raca_cor_mae=='Indígena'].inad.dropna(); lo,hi=proportion_confint(int(x.sum()),len(x),method='wilson'); P['ind']=(len(x),round(100*x.mean(),1),round(100*lo),round(100*hi), int((d.raca_cor_mae=='Indígena').sum()))
m=d[d.raca_cor_mae.isin(R)]
P['esc_tab']=(100*m.pivot_table(index='raca_cor_mae',columns='esc',values='inad')).round(1).to_dict()
P['age_tab']=(100*m.pivot_table(index='raca_cor_mae',columns='faixa_idade',values='inad')).round(1).to_dict()
P['sup_pct']=(100*m.groupby('raca_cor_mae').esc.apply(lambda s:(s=='Ensino superior').mean())).round(0).to_dict()
# excess
w=d[d.raca_cor_mae=='Branca']
for keys,name in [(['faixa_idade'],'idade'),(['faixa_idade','esc'],'idade_esc')]:
    rr=w.groupby(keys).inad.mean(); res={}
    for r in ['Preta','Parda']:
        y=d[(d.raca_cor_mae==r)&d.inad.notna()].dropna(subset=keys)
        e=np.nansum(y.set_index(keys).index.map(rr).to_numpy(dtype=float)); res[r]=(int(y.inad.sum()),round(e),round(y.inad.sum()-e))
    P['exc_'+name]=res
d['sem_sem']=(d.mes_inicio_pre_natal-1)*4.345
w=d[d.raca_cor_mae=='Branca']; wr=w.groupby('faixa_idade').sem_sem.mean(); tw=0
for r in ['Preta','Parda']:
    y=d[(d.raca_cor_mae==r)&d.sem_sem.notna()]; tw+=(y.sem_sem-y.faixa_idade.map(wr)).sum()
P['semanas']=round(tw); P['gest']=round(tw/40)
P['media_sem']=d[d.raca_cor_mae.isin(R)].groupby('raca_cor_mae').sem_sem.mean().round(1).to_dict()
mm=d[d.raca_cor_mae.isin(R)&d.mes_inicio_pre_natal.notna()]
P['tarde']=(100*mm.groupby('raca_cor_mae').mes_inicio_pre_natal.apply(lambda s:(s>=4).mean())).round(1).to_dict()
P['tarde_sup']=(100*mm[mm.esc=='Ensino superior'].groupby('raca_cor_mae').mes_inicio_pre_natal.apply(lambda s:(s>=4).mean())).round(1).to_dict()
P['tarde_negras']=round(100*(mm[mm.raca_cor_mae.isin(['Preta','Parda'])].mes_inicio_pre_natal>=4).mean(),2)
P['tarde_N']=mm[mm.mes_inicio_pre_natal>=4].raca_cor_mae.value_counts().to_dict()
# regressions
mr=m.dropna(subset=['inad','civil','esc']).copy()
h=m.groupby('hosp').size(); big=h[h>=300].index; mr['hospg']=np.where(mr.hosp.isin(big),mr.hosp,'outros')
specs=[('bruto','inad ~ C(raca_cor_mae, Treatment("Branca"))'),('idade','inad ~ C(raca_cor_mae, Treatment("Branca")) + C(faixa_idade)+C(civil)+C(ano)'),('esc','inad ~ C(raca_cor_mae, Treatment("Branca")) + C(faixa_idade)+C(civil)+C(ano)+C(esc)'),('hosp','inad ~ C(raca_cor_mae, Treatment("Branca")) + C(faixa_idade)+C(civil)+C(ano)+C(esc)+C(hospg)')]
P['or']={}
for nm,f in specs:
    r=smf.logit(f,mr).fit(disp=0); k='C(raca_cor_mae, Treatment("Branca"))[T.Preta]'; kp=k.replace('Preta','Parda'); ci=np.exp(r.conf_int())
    P['or'][nm]=(round(np.exp(r.params[k]),2),round(ci.loc[k,0],2),round(ci.loc[k,1],2),round(np.exp(r.params[kp]),2))
r=smf.logit('inad ~ C(raca_cor_mae, Treatment("Branca"))*C(esc) + C(faixa_idade)+C(civil)+C(ano)',mr).fit(disp=0)
P['p_inter_sup']=round(r.pvalues['C(raca_cor_mae, Treatment("Branca"))[T.Preta]:C(esc)[T.Ensino superior]'],3)
# hospitals
hh=m.groupby('hosp').agg(n=('ano','size'),neg=('raca_cor_mae',lambda s:100*s.isin(['Preta','Parda']).mean())).sort_values('n',ascending=False)
top=hh.head(9); P['top9_share']=round(100*top.n.sum()/hh.n.sum(),1); P['neg_range']=(round(top.neg.min()),round(top.neg.max()))
P['nat_share']=(100*m.nat.value_counts(normalize=True)).round(0).to_dict()
P['nat_race']=(100*pd.crosstab(m.raca_cor_mae,m.nat,normalize='index')).round(0).to_dict()
P['inad_nat']=(100*m.pivot_table(index='nat',columns='raca_cor_mae',values='inad')).round(1).to_dict()
B=m[m.raca_cor_mae=='Branca'].groupby('hosp').size(); Pp=m[m.raca_cor_mae=='Preta'].groupby('hosp').size(); i=B.index.union(Pp.index); B=B.reindex(i,fill_value=0); Pp=Pp.reindex(i,fill_value=0)
P['D_preta']=round(0.5*(Pp/Pp.sum()-B/B.sum()).abs().sum(),2)
# bebê
t=m[m.grupo_robson<=5]
P['bp_termo']=(100*t.groupby('raca_cor_mae').baixo_peso.mean()).round(2).to_dict(); P['ap_termo']=(100*t.groupby('raca_cor_mae').apgar5_baixo.mean()).round(2).to_dict()
P['inducao']=(100*m.groupby('raca_cor_mae').inducao_parto.apply(lambda s:(s=='Sim').mean())).round(1).to_dict()
p=m[m.tipo_parto.isin(['Vaginal','Cesário'])].copy(); p['ces']=(p.tipo_parto=='Cesário').astype(int)
P['ces']=(100*p.groupby('raca_cor_mae').ces.mean()).round(1).to_dict(); P['ces_r1']=(100*p[p.grupo_robson==1].groupby('raca_cor_mae').ces.mean()).round(0).to_dict()
P['ap_sup']=(100*m[m.esc=='Ensino superior'].groupby('raca_cor_mae').apgar5_baixo.mean()).round(1).to_dict()
# missing
d['sem_inicio']=d.mes_inicio_pre_natal.isna()
P['miss_faixa']=(100*d.groupby(d.faixa_consultas.fillna('NA')).sem_inicio.mean()).round(1).to_dict()
P['miss_raca']=(100*d.groupby(d.raca_cor_mae.fillna('Sem raça')).sem_inicio.mean()).round(1).to_dict()
ip=(100*d.groupby('hosp').idade_pai.apply(lambda s:s.notna().mean())).round(0); P['pai']=ip.loc[['2022621','7044666','2078376','2078678']].to_dict()
np_=d[d.id_pais_mae.isna()]; P['sem_pais']=(len(np_),round(100*(np_.raca_cor_mae=='Preta').mean()),round(100*np_.inad.mean(),1))
# desfechos x pn (gestação única)
u=d[d.tipo_gravidez==1].copy()
u['pn']=np.select([u.nenhuma_consulta==1,u.mes_inicio_pre_natal>=4,u.mes_inicio_pre_natal<=3],['nenhuma','depois','cedo'],default=None)
u['dom']=(u.local_nascimento=='Domicílio').astype(int); u['bpt']=np.where(u.prematuro==0,u.baixo_peso,np.nan); u['apt']=np.where(u.prematuro==0,u.apgar5_baixo,np.nan)
u['mp']=np.where(u.semana_gestacao.notna(),(u.semana_gestacao<32).astype(float),np.nan)
u['ces']=np.where(u.tipo_parto=='Cesário',1,np.where(u.tipo_parto=='Vaginal',0,np.nan))
P['desf']=(100*u.groupby('pn')[['prematuro','mp','bpt','apt','dom','ces']].mean()).round(2).to_dict(); P['desf_n']=u.pn.value_counts().to_dict()
u['raca']=u.raca_cor_mae.where(u.raca_cor_mae.isin(R),'Outra'); uu=u.dropna(subset=['pn','esc','civil','raca_cor_mae'])
P['or_desf']={}
for y in ['prematuro','bpt','apt','dom']:
    q=uu.dropna(subset=[y]); r=smf.logit(f'{y} ~ C(pn, Treatment("cedo")) + C(raca, Treatment("Branca")) + C(faixa_idade)+C(esc)+C(civil)+C(ano)',q).fit(disp=0); o=np.exp(r.params)
    P['or_desf'][y]={k.split('[T.')[1][:-1]:round(o[k],2) for k in o.index if 'pn' in k or ('raca' in k and 'Preta' in k)}
u['pn2']=u.pn.replace({'nenhuma':'tarde','depois':'tarde'})
u['comp']=np.where(u.prematuro.notna()&u.baixo_peso.notna(),((u.prematuro==1)|(u.baixo_peso==1)).astype(float),np.nan)
bb={}
for r in R:
    for pp in ['cedo','tarde']:
        z=u[(u.raca_cor_mae==r)&(u.pn2==pp)].comp.dropna(); bb[f'{r}|{pp}']=dict(n=int(len(z)),afetados=int(z.sum()),pct=round(100*z.mean(),2),em100=int(math.floor(100*z.mean()+0.5)))
P['bebes']=bb; exc=0
for r in ['Parda','Preta']:
    exc+=bb[f'{r}|tarde']['afetados']-bb[f'{r}|tarde']['n']*bb[f'{r}|cedo']['pct']/100
P['bebes_exc']=round(exc); P['bebes_af']=bb['Parda|tarde']['afetados']+bb['Preta|tarde']['afetados']
P['bp_tarde']=(100*u[u.pn=='depois'].groupby('raca_cor_mae').bpt.mean()).round(1).to_dict()
json.dump(bb,open(OUT/'bebes.json','w'),ensure_ascii=False)
# diploma arcs (superior)
def alocar(cont,total):
    q=total*cont/cont.sum(); k=np.floor(q).astype(int); falta=int(total-k.sum()); k[(q-k).sort_values(ascending=False).index[:falta]]+=1; return k
# Cada arco = [inadequado, nº de consultas, semanas no parto]. Dentro de cada grupo (inadequado / não), as mães
# são ordenadas por consultas e semanas e divididas em fatias iguais; cada arco é a mãe do meio da sua fatia.
# Assim a distribuição inteira aparece, inclusive as caudas (poucas consultas, prematuros), sem valores sorteados.
cem={}
for r in ['Branca','Preta']:
    x=d[(d.raca_cor_mae==r)&(d.esc=='Ensino superior')&d.inad.notna()&d.n_consultas.notna()&d.semana_gestacao.notna()]
    ni=int(math.floor(100*x.inad.mean()+0.5)); arcs=[]
    for v,tot in [(1,ni),(0,100-ni)]:
        y=x[x.inad==v].sort_values(['n_consultas','semana_gestacao']).reset_index(drop=True)
        for i in np.floor((np.arange(tot)+0.5)*len(y)/tot).astype(int):
            arcs.append([v,int(y.n_consultas[i]),int(y.semana_gestacao[i])])
    cem[r]=arcs
json.dump(cem,open(OUT/'cem.json','w'))
P['sup_inad']={r:round(100*d[(d.raca_cor_mae==r)&(d.esc=='Ensino superior')].inad.mean(),1) for r in ['Branca','Preta']}
P['cem']={r:sum(a[0] for a in cem[r]) for r in cem}
# corações: mês da 1ª consulta; 0 = não fez nenhuma consulta (o coração nunca acende).
# "Nenhuma consulta" vale mesmo se houver mês preenchido (194 registros contraditórios), como em 'bebes'.
# Sem mês e sem a informação de nenhuma consulta: fica de fora (não sabemos quando começou).
cor={}; P['cor_pct']={}; P['cor_N']={}
for r in ['Branca','Preta','Negras']:   # Negras = pretas + pardas juntas
    sel=d.raca_cor_mae.isin(['Preta','Parda']) if r=='Negras' else d.raca_cor_mae==r
    x=d[sel]; mm2=pd.Series(np.where(x.nenhuma_consulta==1,0,x.mes_inicio_pre_natal)).dropna().astype(int)
    tm=(mm2==0)|(mm2>=4); tarde=int(math.floor(100*tm.mean()+0.5)); res=[]
    P['cor_pct'][r]=round(100*tm.mean(),2); P['cor_N'][r]=int(tm.sum())
    for grupo,tot in [(mm2[~tm],100-tarde),(mm2[tm],tarde)]:
        c=grupo.value_counts().sort_index(); k=alocar(c,tot)
        for mes,n in k.items(): res+=[int(mes)]*int(n)
    cor[r]=sorted(res,key=lambda m:(m==0,m))   # quem não fez pré-natal fica por último na grade
json.dump(cor,open(OUT/'coracoes.json','w')); P['cor']={r:sum(1 for x in cor[r] if x==0 or x>=4) for r in cor}
# arcos aggregate
RC={'Branca':0,'Parda':1,'Preta':2,'Indígena':3,'Amarela':4}; EC={'Até o fundamental':0,'Ensino médio':1,'Ensino superior':2}
a=d.copy(); a['r']=a.raca_cor_mae.map(RC).fillna(5).astype(int); a['e']=a.esc.map(EC).fillna(3).astype(int)
a['c']=a.n_consultas.clip(upper=30).fillna(-1).astype(int); a['s']=a.semana_gestacao.fillna(-1).astype(int)
g=a.groupby(['ano','r','e','c','s']).size().reset_index(name='n'); json.dump(g.values.tolist(),open(OUT/'arcos.json','w'),separators=(',',':'))
# rastro: idade do pai preenchida, por ano (hospitais privados x maior maternidade, CNES 2022621)
pa=lambda x:(100*x.groupby('ano').idade_pai.apply(lambda s:s.notna().mean())).round(1).to_dict()
P['pai_ano']={'Privados':pa(d[d.nat=='Privada']),'Maior maternidade':pa(d[d.hosp=='2022621'])}
# corações com pretas e pardas juntas (slide do Canva): quantas em 100 começaram no 4º mês ou depois ou não fizeram pré-natal
P['cor_negras']=P['cor']['Negras']
# pontos: inad negras count
P['inad_neg']=int(d[d.raca_cor_mae.isin(['Preta','Parda'])].inad.sum())
P['trend']=(100*m.pivot_table(index='ano',columns='raca_cor_mae',values='inad')).round(1).to_dict()
json.dump(P,open(OUT/'P.json','w'),ensure_ascii=False,default=str,indent=0)
for k,v in P.items(): print(k,':',v)
