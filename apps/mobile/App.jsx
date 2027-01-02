import React, { useState } from 'react';
import { StatusBar, TextInput, View } from 'react-native';
import { DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import Scan from './Scan';
import Membership from './Membership';
import {ConnectedCollection, LibraryProvider, SavedReport, useLibrary} from './Library';
import { Action, Copy, Page, Panel, ThemeContext, Title, themes, useTheme } from './design';
import { demoReports, getDemoReport } from './demoReports.mjs';
import { cohorts, compareManualScenarios } from './scenarios.mjs';
import { rehearsalReport,scanCategories } from './nativeScan.mjs';

const Tabs = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

function Home({ navigation, themeKey, onThemeChange }) {
  const theme = useTheme();
  return <Page>
    <Panel banner>
      <Copy color={theme.gold}>GemPredict</Copy>
      <Title color={theme.bannerText}>Know your cards</Title>
      <Copy color={theme.bannerText}>Capture both sides, revisit a report and compare grading costs in one place.</Copy>
    </Panel>
    <Action onPress={() => navigation.navigate('Scan')}>Start a scan</Action>
    <Action secondary onPress={() => navigation.navigate('Collection')}>Open collection</Action>
    <Action secondary onPress={() => navigation.navigate('Membership')}>Explore membership</Action>
    <Panel>
      <Copy>Design themes</Copy>
      {Object.entries(themes).map(([key, value]) =>
        <Action key={key} selected={key === themeKey} secondary={key !== themeKey}
          onPress={() => onThemeChange(key)}>{value.name}</Action>)}
    </Panel>
    <Copy>Development build with sample reports.</Copy>
  </Page>;
}

function Collection({ navigation }) {
  const library = useLibrary();
  if (library) return <ConnectedCollection library={library} navigation={navigation}/>;
  return <Page>
    <Title>Collection</Title>
    <Copy>Sample saved reports for testing the workflow.</Copy>
    {demoReports.map(card => <Panel key={card.id}>
      <Title>{card.name}</Title>
      <Copy>{card.set} · {card.category}</Copy>
      <Action secondary onPress={() => navigation.navigate('Card report', { id: card.id })}>Open {card.name}</Action>
    </Panel>)}
  </Page>;
}

function Report({ navigation, route }) {
  const card = getDemoReport(route.params?.id);
  if (!card) return <MissingReport navigation={navigation}/>;
  return <Page>
    <Title>{card.name}</Title>
    <Copy>{card.set} · {card.category} · Sample report</Copy>
    <Panel>
      <Copy>Condition and preliminary grade are unavailable for this sample.</Copy>
      <Copy>Review both sides, including centering, corners, edges and surface, before making a submission decision.</Copy>
    </Panel>
    <Action onPress={() => navigation.navigate('Market Intelligence', { id: card.id })}>Market Intelligence</Action>
    <Action secondary onPress={() => navigation.navigate('Grading Economics', { id: card.id })}>Grading Economics</Action>
  </Page>;
}

function MissingReport({ navigation }) {
  return <Page>
    <Title>Report unavailable</Title>
    <Action onPress={() => navigation.navigate('Main', { screen: 'Collection' })}>Open collection</Action>
  </Page>;
}

function Market({ navigation, route, reportCard, onEconomics }) {
  const card = reportCard ?? getDemoReport(route.params?.id);
  if (!card) return <MissingReport navigation={navigation}/>;
  return <Page>
    <Title>{card.name}</Title>
    <Panel>
      <Copy>Completed sales</Copy>
      {cohorts.map(cohort => <Copy key={cohort}>{cohort} · Unavailable</Copy>)}
    </Panel>
    <Panel>
      <Copy>Active asking prices</Copy>
      {card.asking?.length ? <>
        <Copy>Saved research candidates. Prices and availability may have changed.</Copy>
        {card.asking.map(({title,amount,currency},index)=><Copy key={index}>{title} · {currency} {amount.toFixed(2)} asking</Copy>)}
      </> : <Copy>No saved asking prices available.</Copy>}
    </Panel>
    <Copy>Qualified sale prices require exact card and grade evidence. Asking prices stay separate.</Copy>
    <Action onPress={onEconomics ?? (() => navigation.navigate('Grading Economics', { id: card.id }))}>Compare manual scenarios</Action>
  </Page>;
}

function MoneyField({ label, value, onChange, percentage = false }) {
  const theme = useTheme();
  return <View style={{ gap: 5 }}>
    <Copy>{label}</Copy>
    <TextInput accessibilityLabel={label} value={value} onChangeText={onChange} keyboardType="decimal-pad"
      maxLength={percentage ? 6 : 12} placeholder={percentage ? '0.00%' : 'USD'}
      placeholderTextColor={theme.muted} style={{
        color: theme.ink, backgroundColor: theme.surface, borderColor: theme.border,
        borderWidth: 1, borderRadius: 10, minHeight: 48, paddingHorizontal: 12, fontSize: 16,
      }}/>
  </View>;
}

const money = cents => cents == null ? 'Unavailable' :
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(cents / 100);

function Economics({ navigation, route, reportCard }) {
  const card = reportCard ?? getDemoReport(route.params?.id);
  const theme = useTheme();
  const [rawPrice, setRawPrice] = useState('');
  const [gradingFee, setGradingFee] = useState('');
  const [sellingPercent, setSellingPercent] = useState('');
  const [prices, setPrices] = useState({});
  if (!card) return <MissingReport navigation={navigation}/>;
  const scenarios = compareManualScenarios({ rawPrice, gradingFee, sellingPercent, prices });
  const base = scenarios[0].result;
  return <Page>
    <Title>{card.name}</Title>
    <Copy>Manual estimates · USD. Shipping and other costs are excluded in this development worksheet.</Copy>
    <Panel>
      <MoneyField label="Raw resale" value={rawPrice} onChange={setRawPrice}/>
      <MoneyField label="Grading fee per card" value={gradingFee} onChange={setGradingFee}/>
      <MoneyField label="Selling fee for raw and graded" percentage value={sellingPercent} onChange={setSellingPercent}/>
      <Copy>Raw net proceeds · {money(base.rawAlternativeNetCents)}</Copy>
      <Copy>Graded break-even · {money(base.incrementalBreakEvenSalePriceCents)}</Copy>
    </Panel>
    {scenarios.map(({ cohort, result }) => {
      const benefit = result.incrementalBenefitCents;
      return <Panel key={cohort}>
        <MoneyField label={`${cohort} resale`} value={prices[cohort] ?? ''}
          onChange={value => setPrices(previous => ({ ...previous, [cohort]: value }))}/>
        <Copy color={benefit == null || benefit === 0 ? theme.muted : benefit > 0 ? theme.up : theme.down}>
          {benefit == null ? 'Versus selling raw · Unavailable' : `${money(Math.abs(benefit))} ${benefit < 0 ? 'less' : benefit > 0 ? 'more' : 'difference'} versus selling raw`}
        </Copy>
      </Panel>;
    })}
  </Page>;
}

function ReportFlow({card, rehearsal = false}) {
  const [section,setSection] = useState('Report');
  return <View style={{flex:1}}>
    {rehearsal && <Panel><Copy>Rehearsal only. This fixture does not assess your photos.</Copy></Panel>}
    <View style={{flexDirection:'row',justifyContent:'space-evenly',gap:4,padding:8}}>
      {['Report','Market','Economics'].map(label=>
        <Action key={label} selected={section===label} secondary={section!==label} onPress={()=>setSection(label)}>{label}</Action>)}
    </View>
    {section==='Report' && <Page>
      <Title>{card.name}</Title>
      <Copy>{[card.set,card.category,card.date].filter(Boolean).join(' · ')}</Copy>
      <Panel>
        <Copy>{card.identity.status}. {card.identity.printing === 'Unresolved' ? 'Printing unresolved.' : card.identity.printing}</Copy>
        <Copy>{card.grade ? `Saved preliminary PSA ${card.grade.range.join('–')}${['front','back'].includes(card.grade.scope) ? ` (${card.grade.scope} only)` : ''}` :
          'No preliminary grade available.'}</Copy>
      </Panel>
      {card.condition.map(row=><Panel key={row.label}>
        <Copy>{row.label}</Copy>
        <Copy>Front · {row.front}</Copy>
        <Copy>Back · {row.back}</Copy>
      </Panel>)}
    </Page>}
    {section==='Market' && <Market reportCard={card} onEconomics={()=>setSection('Economics')}/>}
    <View style={{flex:1,display:section==='Economics'?'flex':'none'}}>
      <Economics reportCard={card}/>
    </View>
  </View>;
}

function NativeSavedReport(props) {
  return <SavedReport {...props} renderReport={card=><ReportFlow card={card}/>}/>;
}

function Rehearsal({route,navigation}) {
  const category = route.params?.category;
  return Object.hasOwn(scanCategories,category) ? <ReportFlow rehearsal card={rehearsalReport(category)}/> :
    <MissingReport navigation={navigation}/>;
}

function Main({ themeKey, onThemeChange }) {
  const theme = useTheme();
  return <Tabs.Navigator screenOptions={{
    headerShown: false, tabBarActiveTintColor: theme.name === 'Modern Luxury' ? theme.gold : theme.action,
    tabBarInactiveTintColor: theme.muted, tabBarStyle: { backgroundColor: theme.surface, borderColor: theme.border },
    tabBarIcon: () => null, tabBarIconStyle: { display: 'none' },
    tabBarLabelStyle: { fontSize: 14, fontWeight: '600' },
    tabBarItemStyle: { justifyContent: 'center' }, tabBarLabelPosition: 'below-icon',
  }}>
    <Tabs.Screen name="Home">{props => <Home {...props} themeKey={themeKey} onThemeChange={onThemeChange}/>}</Tabs.Screen>
    <Tabs.Screen name="Scan" component={Scan}/>
    <Tabs.Screen name="Collection" component={Collection}/>
  </Tabs.Navigator>;
}

export default function App() {
  const [themeKey, setThemeKey] = useState('classic');
  const theme = themes[themeKey];
  const navigationTheme = { ...DefaultTheme, dark: themeKey === 'luxury', colors: {
    ...DefaultTheme.colors, background: theme.paper, card: theme.surface, text: theme.ink,
    border: theme.border, primary: themeKey === 'luxury' ? theme.gold : theme.action,
  }};
  return <SafeAreaProvider>
    <ThemeContext.Provider value={theme}>
      <StatusBar barStyle={themeKey === 'luxury' ? 'light-content' : 'dark-content'}/>
      <LibraryProvider>
      <NavigationContainer theme={navigationTheme}>
        <Stack.Navigator screenOptions={{ headerTitleAlign: 'center',
          contentStyle: { backgroundColor: theme.paper } }}>
          <Stack.Screen name="Main" options={{ title: 'GemPredict' }}>
            {() => <Main themeKey={themeKey} onThemeChange={setThemeKey}/>}
          </Stack.Screen>
          <Stack.Screen name="Membership" component={Membership}/>
          <Stack.Screen name="Card report" component={Report}/>
          <Stack.Screen name="Saved report" component={NativeSavedReport}/>
          <Stack.Screen name="Scan rehearsal" component={Rehearsal}/>
          <Stack.Screen name="Market Intelligence" component={Market}/>
          <Stack.Screen name="Grading Economics" component={Economics}/>
        </Stack.Navigator>
      </NavigationContainer>
      </LibraryProvider>
    </ThemeContext.Provider>
  </SafeAreaProvider>;
}
