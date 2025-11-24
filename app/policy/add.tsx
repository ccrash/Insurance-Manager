import { router } from 'expo-router'
import { useState } from 'react'
import { Pressable, ScrollView, Text, View } from 'react-native'

import { useAppDispatch } from '@/store/hooks'
import { createPolicy } from '@/store/slices/policiesSlice'
import { CoverageType, CreatePolicyDTO, InsuranceType } from '@/types'

import { InputDatapicker } from '@/components/atoms/input_datapicker'
import { InputText } from '@/components/atoms/input_text'

const INSURANCE_TYPES: InsuranceType[] = ['car', 'van', 'motorbike', 'house']

const VEHICLE_COVERAGE_TYPES: CoverageType[] = ['comprehensive', 'third_party_fire_theft', 'third_party_only']
const HOUSE_COVERAGE_TYPES: CoverageType[] = ['buildings_and_contents', 'buildings_only', 'contents_only']

const PROPERTY_TYPES = ['detached', 'semi_detached', 'terraced', 'flat', 'bungalow'] as const

type EndDatePreset = '6months' | '1year' | '2years' | 'custom'

export default function AddPolicyScreen() {
  const dispatch = useAppDispatch()

  const [type, setType] = useState<InsuranceType>('car')
  const [provider, setProvider] = useState('')
  const [policyNumber, setPolicyNumber] = useState('')
  const [premium, setPremium] = useState('')

  // Date fields
  const [startDate, setStartDate] = useState(new Date())
  const [endDatePreset, setEndDatePreset] = useState<EndDatePreset>('1year')
  const [customEndDate, setCustomEndDate] = useState(() => {
    const date = new Date()
    date.setFullYear(date.getFullYear() + 1)
    return date
  })

  // Coverage fields
  const [coverageType, setCoverageType] = useState<CoverageType>('comprehensive')
  const [excess, setExcess] = useState('')

  // Vehicle-specific fields
  const [vehicleValue, setVehicleValue] = useState('')
  const [ncdYears, setNcdYears] = useState('')
  const [driverAge, setDriverAge] = useState('')
  const [businessUse, setBusinessUse] = useState(false)
  const [goodsInTransit, setGoodsInTransit] = useState('')
  const [engineCC, setEngineCC] = useState('')

  // House-specific fields
  const [propertyType, setPropertyType] = useState<typeof PROPERTY_TYPES[number]>('flat')
  const [buildingsAmount, setBuildingsAmount] = useState('')
  const [contentsAmount, setContentsAmount] = useState('')

  // Calculate end date based on preset or custom
  const getEndDate = (): Date => {
    if (endDatePreset === 'custom') {
      return customEndDate
    }

    const date = new Date(startDate)
    switch (endDatePreset) {
      case '6months':
        date.setMonth(date.getMonth() + 6)
        break
      case '1year':
        date.setFullYear(date.getFullYear() + 1)
        break
      case '2years':
        date.setFullYear(date.getFullYear() + 2)
        break
    }
    return date
  }

  const handleSave = async () => {
    const endDate = getEndDate()

    // Build coverage based on insurance type
    let coverage: any = {
      type: coverageType,
      excess: parseFloat(excess) || 0,
      includes: [],
    }

    if (type === 'car') {
      coverage = {
        ...coverage,
        vehicleValue: parseFloat(vehicleValue) || 0,
        ncdYears: ncdYears ? parseInt(ncdYears) : undefined,
        driverAge: parseInt(driverAge) || 25,
      }
    } else if (type === 'van') {
      coverage = {
        ...coverage,
        vehicleValue: parseFloat(vehicleValue) || 0,
        ncdYears: ncdYears ? parseInt(ncdYears) : undefined,
        businessUse,
        goodsInTransit: goodsInTransit ? parseFloat(goodsInTransit) : undefined,
      }
    } else if (type === 'motorbike') {
      coverage = {
        ...coverage,
        vehicleValue: parseFloat(vehicleValue) || 0,
        ncdYears: ncdYears ? parseInt(ncdYears) : undefined,
        engineCC: parseInt(engineCC) || 0,
      }
    } else if (type === 'house') {
      coverage = {
        ...coverage,
        propertyType,
        buildingsAmount: buildingsAmount ? parseFloat(buildingsAmount) : undefined,
        contentsAmount: contentsAmount ? parseFloat(contentsAmount) : undefined,
      }
    }

    const policyData: CreatePolicyDTO = {
      type,
      provider,
      policyNumber,
      premium: parseFloat(premium) || 0,
      startDate: startDate.toISOString().split('T')[0],
      endDate: endDate.toISOString().split('T')[0],
      coverage,
    }

    await dispatch(createPolicy(policyData)).unwrap()
    router.back()
  }

  // Get available coverage types based on insurance type
  const availableCoverageTypes = type === 'house' ? HOUSE_COVERAGE_TYPES : VEHICLE_COVERAGE_TYPES

  const isVehicle = type === 'car' || type === 'van' || type === 'motorbike'

  return (
    <View className="flex-1 bg-background dark:bg-background-dark pb-8">
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        {/* Insurance Type */}
        <View className="mb-5">
          <Text className="font-semibold text-text dark:text-white mb-2">
            Insurance Type
          </Text>
          <View className="flex-row gap-2">
            {INSURANCE_TYPES.map((t) => (
              <Pressable
                key={t}
                className={`flex-1 p-3 rounded-lg items-center border ${
                  type === t
                    ? 'bg-primary dark:bg-primary-dark border-primary dark:border-primary-dark'
                    : 'bg-white dark:bg-surface-dark border-border dark:border-border-dark'
                }`}
                onPress={() => setType(t)}
              >
                <Text
                  className={`text-xs font-semibold capitalize ${
                    type === t ? 'text-white' : 'text-text dark:text-white'
                  }`}
                >
                  {t}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        <InputText
          title="Provider"
          value={provider}
          placeholder="e.g. Admiral, Aviva"
          onChange={setProvider}
        />

        <InputText
          title="Policy Number"
          value={policyNumber}
          placeholder="e.g. ADM-2024-12345"
          onChange={setPolicyNumber}
        />

        <InputText
          title="Annual Premium (£)"
          value={premium}
          placeholder="e.g. 450.00"
          keyboardType='numeric'
          onChange={setPremium}
        />

        {/* Start Date */}
        <InputDatapicker
          title="Start Date"
          value={startDate}
          onChange={setStartDate}
        />

        {/* End Date Selection */}
        <View className="mb-5">
          <Text className="font-semibold text-text dark:text-white mb-2">
            Policy Duration
          </Text>
          <View className="flex-row gap-2 mb-3">
            {[
              { label: '6 Months', value: '6months' as EndDatePreset },
              { label: '1 Year', value: '1year' as EndDatePreset },
              { label: '2 Years', value: '2years' as EndDatePreset },
              { label: 'Custom', value: 'custom' as EndDatePreset },
            ].map((option) => (
              <Pressable
                key={option.value}
                className={`flex-1 p-3 rounded-lg items-center border ${
                  endDatePreset === option.value
                    ? 'bg-primary dark:bg-primary-dark border-primary dark:border-primary-dark'
                    : 'bg-white dark:bg-surface-dark border-border dark:border-border-dark'
                }`}
                onPress={() => setEndDatePreset(option.value)}
              >
                <Text
                  className={`text-xs font-semibold ${
                    endDatePreset === option.value ? 'text-white' : 'text-text dark:text-white'
                  }`}
                >
                  {option.label}
                </Text>
              </Pressable>
            ))}
          </View>

          {endDatePreset === 'custom' && (
            <InputDatapicker
              title="Custom End Date"
              value={customEndDate}
              onChange={setCustomEndDate}
            />
          )}

          <View className="bg-surface dark:bg-surface-dark p-3 rounded-lg">
            <Text className="text-xs text-text-secondary dark:text-text-secondary-dark">
              End Date: {getEndDate().toLocaleDateString()}
            </Text>
          </View>
        </View>

        {/* Coverage Type */}
        <View className="mb-5">
          <Text className="font-semibold text-text dark:text-white mb-2">
            Coverage Type
          </Text>
          <View className="flex-row flex-wrap gap-2">
            {availableCoverageTypes.map((ct) => (
              <Pressable
                key={ct}
                className={`px-4 py-2.5 rounded-lg border ${
                  coverageType === ct
                    ? 'bg-primary dark:bg-primary-dark border-primary dark:border-primary-dark'
                    : 'bg-white dark:bg-surface-dark border-border dark:border-border-dark'
                }`}
                onPress={() => setCoverageType(ct)}
              >
                <Text
                  className={`text-xs font-semibold capitalize ${
                    coverageType === ct ? 'text-white' : 'text-text dark:text-white'
                  }`}
                >
                  {ct.replace(/_/g, ' ')}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        {/* Excess */}
        <InputText
          title="Excess (£)"
          value={excess}
          placeholder="e.g. 250"
          keyboardType='numeric'
          onChange={setExcess}
        />

        {/* Vehicle-specific fields */}
        {isVehicle && (
          <>
            <InputText
              title="Vehicle Value (£)"
              value={vehicleValue}
              placeholder="e.g. 15000"
              keyboardType='numeric'
              onChange={setVehicleValue}
            />

            <InputText
              title="No Claims Discount (years, optional)"
              value={ncdYears}
              placeholder="e.g. 5"
              onChange={setNcdYears}
            />
          </>
        )}

        {/* Car-specific fields */}
        {type === 'car' && (
          <InputText
            title="Driver Age"
            value={driverAge}
            placeholder="e.g. 35"
            keyboardType='numeric'
            onChange={setDriverAge}
          />
        )}

        {/* Van-specific fields */}
        {type === 'van' && (
          <>
            <View className="mb-5">
              <View className="flex-row items-center justify-between mb-2">
                <Text className="font-semibold text-text dark:text-white">
                  Business Use
                </Text>
                <Pressable
                  className={`w-12 h-6 rounded-full ${
                    businessUse
                      ? 'bg-primary dark:bg-primary-dark'
                      : 'bg-gray-300 dark:bg-gray-600'
                  }`}
                  onPress={() => setBusinessUse(!businessUse)}
                >
                  <View
                    className={`w-5 h-5 rounded-full bg-white shadow-sm ${
                      businessUse ? 'ml-6' : 'ml-0.5'
                    } mt-0.5`}
                  />
                </Pressable>
              </View>
            </View>

            <InputText
              title="Goods in Transit Cover (£, optional)"
              value={goodsInTransit}
              placeholder="e.g. 5000"
              keyboardType='numeric'
              onChange={setGoodsInTransit}
            />
          </>
        )}

        {/* Motorbike-specific fields */}
        {type === 'motorbike' && (
          <InputText
            title="Engine CC"
            value={engineCC}
            placeholder="e.g. 600"
            keyboardType='numeric'
            onChange={setEngineCC}
          />
        )}

        {/* House-specific fields */}
        {type === 'house' && (
          <>
            <View className="mb-5">
              <Text className="font-semibold text-text dark:text-white mb-2">
                Property Type
              </Text>
              <View className="flex-row flex-wrap gap-2">
                {PROPERTY_TYPES.map((pt) => (
                  <Pressable
                    key={pt}
                    className={`px-4 py-2.5 rounded-lg border ${
                      propertyType === pt
                        ? 'bg-primary dark:bg-primary-dark border-primary dark:border-primary-dark'
                        : 'bg-white dark:bg-surface-dark border-border dark:border-border-dark'
                    }`}
                    onPress={() => setPropertyType(pt)}
                  >
                    <Text
                      className={`text-xs font-semibold capitalize ${
                        propertyType === pt ? 'text-white' : 'text-text dark:text-white'
                      }`}
                    >
                      {pt.replace(/_/g, ' ')}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>

            {(coverageType === 'buildings_and_contents' || coverageType === 'buildings_only') && (
              <InputText
                title="Buildings Cover Amount (£)"
                value={buildingsAmount}
                placeholder="e.g. 250000"
                keyboardType='numeric'
                onChange={setBuildingsAmount}
              />
            )}

            {(coverageType === 'buildings_and_contents' || coverageType === 'contents_only') && (
              <InputText
                title="Contents Cover Amount (£)"
                value={contentsAmount}
                placeholder="e.g. 30000"
                keyboardType='numeric'
                onChange={setContentsAmount}
              />
            )}
          </>
        )}
      </ScrollView>

      <View className="flex-row p-4 gap-3 border-t border-border dark:border-border-dark">
        <Pressable
          className="flex-1 p-4 rounded-lg items-center bg-white dark:bg-surface-dark border border-border dark:border-border-dark"
          onPress={() => router.back()}
        >
          <Text className="font-semibold text-text-secondary dark:text-text-secondary-dark">Cancel</Text>
        </Pressable>
        <Pressable
          className="flex-1 p-4 rounded-lg items-center bg-primary dark:bg-primary-dark"
          onPress={handleSave}
        >
          <Text className="font-semibold text-white">Save Policy</Text>
        </Pressable>
      </View>
    </View>
  )
}
